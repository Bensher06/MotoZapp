import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getBookings,
  insertBooking,
  updateBookingStatus,
} from '../utils/supabaseRest';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';

// Use a new storage key so any old sample/mock bookings are ignored.
const STORAGE_KEY = 'motozapp-bookings-v4';

/*
 * BOOKING STATUS FLOW:
 * 1. pending - Customer created booking, waiting for mechanic
 * 2. accepted - Mechanic accepted the job
 * 3. on_the_way - Mechanic traveling to customer
 * 4. nearby - Mechanic is nearby
 * 5. arrived - Mechanic arrived at customer location
 * 6. in_progress - Repair work in progress
 * 7. work_completed - Work done, waiting for payment
 * 8. completed - Job fully completed with earnings recorded
 * 9. cancelled - Booking was cancelled
 */

export const BOOKING_STATUSES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  ON_THE_WAY: 'on_the_way',
  NEARBY: 'nearby',
  ARRIVED: 'arrived',
  IN_PROGRESS: 'in_progress',
  WORK_COMPLETED: 'work_completed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const STATUS_LABELS = {
  pending: 'Waiting for Mechanic',
  accepted: 'Mechanic Accepted',
  on_the_way: 'Mechanic On The Way',
  nearby: 'Mechanic Nearby',
  arrived: 'Mechanic Arrived',
  in_progress: 'Repair In Progress',
  work_completed: 'Work Completed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const BookingContext = createContext();

export function BookingProvider({ children }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { addSuccess, addInfo } = useNotifications();
  const bookingsRef = useRef([]);

  useEffect(() => {
    bookingsRef.current = bookings;
  }, [bookings]);

  // Map raw database row to booking object
  const mapBookingRow = (row) => ({
    id: row.id,
    createdAt: row.created_at,
    mechanic: row.mechanic || null,
    shop: row.shop || null,
    type: row.type,
    schedule: row.schedule_text || row.schedule || '',
    notes: row.notes || '',
    locationDescription: row.location_description || '',
    status: row.status,
    hidden_from_history: row.hidden_from_history || false,
    customerLocation:
      typeof row.customer_latitude === 'number' &&
      typeof row.customer_longitude === 'number'
        ? {
            latitude: row.customer_latitude,
            longitude: row.customer_longitude,
          }
        : null,
    customer:
      row.customer_name || row.customer_phone || row.customer_vehicle || row.customer
        ? row.customer || {
            name: row.customer_name || null,
            phone: row.customer_phone || null,
            vehicle: row.customer_vehicle || null,
            email: row.customer_email || null,
          }
        : null,
    customerEmail: row.customer_email || null,
  });

  useEffect(() => {
    if (!user?.email) {
      setBookings([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadFromSupabase = async (detectChanges) => {
      try {
        const data = await getBookings(user.email);
        const mapped = data
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )
          .map(mapBookingRow);

        if (detectChanges) {
          const prev = bookingsRef.current;
          mapped.forEach((b) => {
            const old = prev.find((p) => p.id === b.id);
            if (old && old.status !== b.status) {
              // Notify user of status changes
              if (b.status === 'accepted') {
                addSuccess('A mechanic accepted your booking!', {
                  type: 'bookingAccepted',
                  mechanic: b.mechanic,
                });
              } else if (b.status === 'on_the_way') {
                addInfo('Mechanic is on the way!');
              } else if (b.status === 'nearby') {
                addInfo('Mechanic is nearby!');
              } else if (b.status === 'arrived') {
                addSuccess('Mechanic has arrived!');
              } else if (b.status === 'in_progress') {
                addInfo('Repair work has started');
              } else if (b.status === 'work_completed') {
                addSuccess('Repair work completed!');
              } else if (b.status === 'completed') {
                addSuccess('Job completed successfully!');
              }
            }
          });
        }

        if (!cancelled) {
          setBookings(mapped);
          try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
          } catch (e) {
            console.warn('Failed to cache bookings locally', e);
          }
        }
      } catch (error) {
        console.warn('Failed to load bookings from Supabase', error);
        if (!cancelled) {
          const stored = await AsyncStorage.getItem(STORAGE_KEY);
          if (stored) {
            setBookings(JSON.parse(stored));
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    // Initial load without notifications
    setLoading(true);
    void loadFromSupabase(false);

    // Poll periodically to pick up mechanic updates
    const id = setInterval(() => {
      void loadFromSupabase(true);
    }, 3000); // Poll every 3 seconds for responsive updates

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [user?.email]);

  const persist = async (next) => {
    setBookings(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn('Failed to persist bookings', e);
    }
  };

  const createBooking = async ({
    mechanic,
    shop,
    type = 'On-call repair',
    schedule,
    notes,
    locationDescription,
    customerLocation,
  }) => {
    const now = new Date().toISOString();

    let remoteId = null;
    if (user?.email) {
      try {
        const baseRow = {
          customer_email: user.email,
          // Note: customer_id is UUID type and nullable, so we don't send it
          // The database will handle it automatically if needed
          type: type || 'On-call repair', // Ensure type is never null
          service_type: type || 'On-call repair', // Map to service_type column (required)
          schedule_text: schedule || '',
          notes: notes || '',
          location_description: locationDescription || '',
          status: 'pending',
          created_at: now,
          customer_name: user.fullName || null,
          customer_phone: user.phone || null,
          customer_vehicle: user.vehicle || null,
        };
        
        // If mechanic is provided, include it in the booking
        // This allows direct assignment to a specific mechanic
        if (mechanic && mechanic.email) {
          baseRow.mechanic = {
            name: mechanic.name || null,
            email: mechanic.email,
            phone: mechanic.phone || null,
            avatarUrl: mechanic.avatarUrl || null,
            rating: mechanic.rating || 0,
            jobsDone: mechanic.jobsDone || mechanic.totalJobs || 0,
            skills: mechanic.skills || [],
            experience: mechanic.experience || mechanic.certifications || null,
          };
        }
        
        // Debug: Log what we're sending to Supabase
        console.log('[BookingContext] Creating booking with data:', {
          customer_email: baseRow.customer_email,
          customer_id: baseRow.customer_id,
          type: baseRow.type,
          customer_name: baseRow.customer_name,
          status: baseRow.status,
          has_mechanic: !!baseRow.mechanic,
          mechanic_email: baseRow.mechanic?.email,
        });
        const rowToInsert =
          customerLocation &&
          typeof customerLocation.latitude === 'number' &&
          typeof customerLocation.longitude === 'number'
            ? {
                ...baseRow,
                customer_latitude: customerLocation.latitude,
                customer_longitude: customerLocation.longitude,
              }
            : baseRow;
        const inserted = await insertBooking(rowToInsert);
        if (Array.isArray(inserted) && inserted.length > 0 && inserted[0].id) {
          remoteId = inserted[0].id;
        }
      } catch (error) {
        console.warn('Failed to create booking in Supabase', error);
      }
    }

    const id = remoteId ?? `bk-${Date.now()}`;

    const booking = {
      id,
      createdAt: now,
      mechanic: mechanic || null,
      shop: shop || null,
      type,
      schedule,
      notes,
      locationDescription,
      status: 'pending',
      customerLocation: customerLocation || null,
      customer:
        user?.fullName || user?.phone || user?.vehicle
          ? {
              name: user.fullName || null,
              phone: user.phone || null,
              vehicle: user.vehicle || null,
              email: user.email || null,
            }
          : null,
      customerEmail: user?.email || null,
    };

    await persist([booking, ...bookings]);
    return booking;
  };

  const updateStatus = async (id, status, extra = {}) => {
    const next = bookings.map((b) =>
      b.id === id ? { ...b, status, ...extra } : b,
    );
    await persist(next);

    updateBookingStatus(id, { status, ...extra }).catch((error) =>
      console.warn('Failed to update booking status in Supabase', error),
    );
  };

  const cancelBooking = async (id) => {
    await updateStatus(id, 'cancelled');
  };

  const deleteBooking = async (id) => {
    // Mark booking as hidden from history (don't delete, just hide)
    // Update local state to mark as hidden
    const next = bookings.map((b) =>
      b.id === id ? { ...b, hidden_from_history: true } : b
    );
    await persist(next);

    // Update in Supabase - set hidden_from_history flag
    try {
      await updateBookingStatus(id, { hidden_from_history: true });
    } catch (error) {
      console.warn('Failed to hide booking from history in Supabase', error);
      // Revert local state if update failed
      await persist(bookings);
      throw error;
    }
  };

  // Get active booking for customer
  const getActiveBooking = () => {
    const activeStatuses = ['accepted', 'on_the_way', 'nearby', 'arrived', 'in_progress', 'work_completed'];
    return bookings.find((b) => activeStatuses.includes(b.status)) || null;
  };

  return (
    <BookingContext.Provider
      value={{
        bookings,
        loading,
        createBooking,
        updateStatus,
        cancelBooking,
        deleteBooking,
        getActiveBooking,
        BOOKING_STATUSES,
        STATUS_LABELS,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  return useContext(BookingContext);
}
