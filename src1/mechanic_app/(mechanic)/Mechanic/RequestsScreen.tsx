import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useNotifications } from '../../../contexts/NotificationContext';
import { useMechanic } from '../context/mechanicContext';
import { 
  getBookings, 
  updateBookingStatus,
  insertMechanicEarning,
} from '../../../utils/supabaseRest';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';

type TabKey = 'pending' | 'active' | 'completed';

const PHASE_ORDER = [
  'pending',
  'accepted',
  'on_the_way',
  'nearby',
  'arrived',
  'in_progress',
  'work_completed',
  'completed',
] as const;
type PhaseKey = (typeof PHASE_ORDER)[number];

const PHASE_LABELS: Record<PhaseKey, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  on_the_way: 'On the way',
  nearby: 'Nearby',
  arrived: 'Arrived',
  in_progress: 'Repairing',
  work_completed: 'Work Completed',
  completed: 'Job Completed',
};

const PHASE_ICONS: Record<PhaseKey, string> = {
  pending: 'time-outline',
  accepted: 'checkmark-circle-outline',
  on_the_way: 'car-outline',
  nearby: 'location-outline',
  arrived: 'flag-outline',
  in_progress: 'construct-outline',
  work_completed: 'checkmark-done-outline',
  completed: 'trophy-outline',
};

type Coordinates = { latitude: number; longitude: number };

export const RequestsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { addSuccess, addError } = useNotifications();
  const { mechanic } = useMechanic();
  const [tab, setTab] = useState<TabKey>('pending');
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [selected, setSelected] = useState<any | null>(null);
  const [mechanicLocation, setMechanicLocation] = useState<Coordinates | null>(null);
  const [advancing, setAdvancing] = useState<boolean>(false);
  
  // Earnings modal state
  const [showEarningsModal, setShowEarningsModal] = useState(false);
  const [earningsAmount, setEarningsAmount] = useState('');
  const [earningsDescription, setEarningsDescription] = useState('');

  const refresh = async () => {
    try {
      setLoading(true);
      console.log('[Mechanic Requests] Starting refresh...');
      const data = await getBookings(undefined as any);
      console.log('[Mechanic Requests] Raw API response:', data);
      
      // Debug: Log pending bookings count
      const pendingCount = data?.filter((r: any) => String(r.status || '').toLowerCase() === 'pending').length || 0;
      console.log(`[Mechanic Requests] Fetched ${data?.length || 0} bookings, ${pendingCount} pending`);
      console.log(`[Mechanic Requests] Logged in mechanic email: ${mechanic?.email || 'NOT SET'}`);
      
      // Debug: Log all pending bookings details
      if (pendingCount > 0) {
        const pendingBookings = data?.filter((r: any) => String(r.status || '').toLowerCase() === 'pending') || [];
        console.log('[Mechanic Requests] Pending bookings details:', pendingBookings.map((b: any) => {
          // Parse mechanic email from JSONB
          let mechanicEmail = null;
          if (b.mechanic) {
            if (typeof b.mechanic === 'object' && b.mechanic.email) {
              mechanicEmail = b.mechanic.email;
            } else if (typeof b.mechanic === 'string') {
              try {
                const parsed = JSON.parse(b.mechanic);
                mechanicEmail = parsed?.email;
              } catch {
                mechanicEmail = null;
              }
            }
          }
          return {
            id: b.id,
            type: b.type,
            customer_name: b.customer_name,
            status: b.status,
            mechanic_email: mechanicEmail,
            mechanic_raw: b.mechanic,
          };
        }));
      }
      
      const mapped =
        data?.map((row: any) => {
          // Parse mechanic from JSONB if it's a string
          let mechanicData = row.mechanic;
          if (mechanicData && typeof mechanicData === 'string') {
            try {
              mechanicData = JSON.parse(mechanicData);
            } catch {
              mechanicData = null;
            }
          }
          
          return {
            id: row.id,
            type: row.type,
            schedule: row.schedule_text || row.schedule || '',
            notes: row.notes || '',
            locationDescription: row.location_description || '',
            status: row.status || 'pending', // Ensure status is always set
            mechanic: mechanicData || null,
          customer:
            row.customer ||
            // Always create customer object, even if all fields are NULL
            {
              name: row.customer_name || null,
              phone: row.customer_phone || null,
              vehicle: row.customer_vehicle || null,
              email: row.customer_email || null,
            },
          customerEmail: row.customer_email || null,
          customerLocation:
            typeof row.customer_latitude === 'number' &&
            typeof row.customer_longitude === 'number'
              ? {
                  latitude: row.customer_latitude,
                  longitude: row.customer_longitude,
                }
              : null,
          };
        }) ?? [];
      setBookings(mapped);
      
      // Debug: Log the mapped bookings
      console.log('[Mechanic Requests] Mapped bookings:', mapped.map((b: any) => ({
        id: b.id,
        status: b.status,
        type: b.type,
        hasCustomer: !!b.customer,
        customerName: b.customer?.name,
      })));
      
      // Sync selected booking with refreshed data if modal is open
      if (selected) {
        const updatedSelected = mapped.find((b: any) => b.id === selected.id);
        if (updatedSelected) {
          setSelected(updatedSelected);
        }
      }
    } catch (e: any) {
      console.error('[Mechanic Requests] Failed to load bookings:', e);
      console.error('[Mechanic Requests] Error details:', {
        message: e?.message,
        status: e?.status,
        response: e?.response,
      });
      addError(`Failed to load bookings: ${e?.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    // Poll for updates
    const interval = setInterval(() => {
      void refresh();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.LocationAccuracy.Balanced,
        });
        setMechanicLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      } catch (e) {
        console.warn('Failed to get mechanic location', e);
      }
    };

    void loadLocation();
    
    // Update location periodically
    const locationInterval = setInterval(loadLocation, 30000);
    return () => clearInterval(locationInterval);
  }, []);

  const filtered = useMemo(() => {
    if (!mechanic) {
      console.log('[Mechanic Requests] No mechanic, returning empty');
      return [];
    }
    const result = bookings.filter((b) => {
      if (tab === 'pending') {
        // Normalize status to handle case sensitivity
        const normalizedStatus = String(b.status || '').trim().toLowerCase();
        const isPending = normalizedStatus === 'pending';
        
        if (isPending) {
          // Show ALL pending bookings so any mechanic can see and accept them
          // Check if already assigned to another mechanic
          let mechanicEmail = null;
          if (b.mechanic) {
            if (typeof b.mechanic === 'object') {
              mechanicEmail = b.mechanic.email || b.mechanic?.email;
            } else if (typeof b.mechanic === 'string') {
              try {
                const parsed = JSON.parse(b.mechanic);
                mechanicEmail = parsed?.email;
              } catch {
                mechanicEmail = null;
              }
            }
          }
          
          const isAssignedToMe = mechanicEmail && 
            mechanicEmail.toLowerCase() === mechanic.email.toLowerCase();
          const isAssignedToOther = mechanicEmail && 
            mechanicEmail.toLowerCase() !== mechanic.email.toLowerCase();
          const isUnassigned = !mechanicEmail;
          
          // Show if: unassigned, assigned to me, OR assigned to another (for visibility)
          // But we'll disable the accept button if assigned to another
          const shouldShow = true; // Show all pending bookings
          
          if (shouldShow) {
            console.log('[Mechanic Requests] Found pending booking:', {
              id: b.id,
              type: b.type,
              customer: b.customer?.name,
              assignedToMe: isAssignedToMe,
              assignedToOther: isAssignedToOther,
              unassigned: isUnassigned,
              mechanicEmail: mechanicEmail,
              myEmail: mechanic.email,
            });
          }
          
          return shouldShow;
        }
        return false;
      }
      if (tab === 'active') {
        const activeStatuses = ['accepted', 'on_the_way', 'nearby', 'arrived', 'in_progress', 'work_completed'];
        return (
          activeStatuses.includes(b.status) &&
          b.mechanic &&
          b.mechanic.email === mechanic.email
        );
      }
      if (tab === 'completed') {
        return (
          b.status === 'completed' &&
          b.mechanic &&
          b.mechanic.email === mechanic.email
        );
      }
      return false;
    });
    console.log(`[Mechanic Requests] Filtered ${result.length} bookings for tab: ${tab}`);
    return result;
  }, [bookings, tab, mechanic]);

  const handleAccept = async (id: string) => {
    if (!mechanic) return;

    const mechanicSnapshot = {
      name: mechanic.name,
      email: mechanic.email,
      phone: mechanic.phone,
      avatarUrl: mechanic.avatarUrl,
      latitude: mechanicLocation?.latitude,
      longitude: mechanicLocation?.longitude,
      rating: mechanic.rating,
      jobsDone: mechanic.totalJobs,
      skills: mechanic.skills,
      experience: mechanic.certifications,
    };

    await updateBookingStatus(id, {
      status: 'accepted',
      mechanic: mechanicSnapshot,
    });

    addSuccess('Booking accepted!');
    await refresh();
    setTab('active');
  };

  const handleRecordEarnings = async () => {
    if (!selected || !earningsAmount || !mechanic) return;
    
    const amount = parseFloat(earningsAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid earnings amount.');
      return;
    }

    try {
      // Insert earnings record
      await insertMechanicEarning({
        mechanic_email: mechanic.email,
        booking_id: selected.id,
        amount: amount,
        description: earningsDescription || `Job completed: ${selected.type}`,
      });

      // Update booking to completed
      await updateBookingStatus(selected.id, { status: 'completed' });

      addSuccess(`Earnings of ₱${amount.toLocaleString()} recorded!`);
      setShowEarningsModal(false);
      setEarningsAmount('');
      setEarningsDescription('');
      setSelected(null);
      setTab('completed');
      await refresh();
    } catch (e: any) {
      addError(`Failed to record earnings: ${e?.message || 'Unknown error'}`);
    }
  };

  const normalizeStatus = (status: string | undefined | null): string => {
    return String(status || '').trim().toLowerCase();
  };

  const getPhaseIndex = (status: string | undefined | null): number => {
    const normalized = normalizeStatus(status);
    for (let i = 0; i < PHASE_ORDER.length; i++) {
      if (PHASE_ORDER[i].toLowerCase() === normalized) {
        return i;
      }
    }
    return -1;
  };

  const handleAdvancePhase = async () => {
    if (!selected || !mechanic || advancing) return;

    const currentStatus = normalizeStatus(selected.status);
    const currentIndex = getPhaseIndex(currentStatus);
    
    console.log('Advance Phase Debug:', {
      currentStatus,
      currentIndex,
      selectedStatus: selected.status,
      phaseOrder: PHASE_ORDER,
    });

    if (currentIndex === -1) {
      addError(`Unknown status: ${selected.status}`);
      return;
    }
    
    if (currentIndex >= PHASE_ORDER.length - 1) {
      addError('Job is already completed');
      return;
    }

    // Special handling for work_completed -> need to record earnings
    if (currentStatus === 'work_completed') {
      setShowEarningsModal(true);
      return;
    }

    const nextStatus = PHASE_ORDER[currentIndex + 1];
    console.log('Advancing to:', nextStatus);
    
    setAdvancing(true);

    try {
      // Update mechanic location along with status
      const updateData: any = { status: nextStatus };
      
      if (mechanicLocation) {
        // Update the mechanic object with current location
        const updatedMechanic = {
          ...selected.mechanic,
          latitude: mechanicLocation.latitude,
          longitude: mechanicLocation.longitude,
        };
        updateData.mechanic = updatedMechanic;
      }
      
      await updateBookingStatus(selected.id, updateData);

      addSuccess(`Status updated: ${PHASE_LABELS[nextStatus as PhaseKey]}`);
      
      // Update local selected state immediately
      const updatedSelected = { 
        ...selected, 
        status: nextStatus,
        mechanic: updateData.mechanic || selected.mechanic,
      };
      setSelected(updatedSelected);
      
      // Refresh bookings list
      await refresh();

      if (nextStatus === 'completed') {
        setTab('completed');
        setSelected(null);
      }
    } catch (e: any) {
      console.error('Failed to advance phase:', e);
      addError(`Failed to update: ${e?.message || 'Unknown error'}`);
    } finally {
      setAdvancing(false);
    }
  };

  const getNextPhaseLabel = () => {
    if (!selected) return 'Update Status';
    const currentStatus = normalizeStatus(selected.status);
    const currentIndex = getPhaseIndex(currentStatus);
    
    if (currentStatus === 'work_completed') return 'Record Earnings & Complete';
    if (currentStatus === 'completed') return 'Job Completed';
    if (currentIndex >= 0 && currentIndex < PHASE_ORDER.length - 1) {
      const nextStatus = PHASE_ORDER[currentIndex + 1] as PhaseKey;
      return `Mark as: ${PHASE_LABELS[nextStatus]}`;
    }
    return 'Update Status';
  };

  const canAdvance = () => {
    if (!selected) return false;
    const currentStatus = normalizeStatus(selected.status);
    if (currentStatus === 'completed') return false;
    // Also check if we have a valid phase index
    const currentIndex = getPhaseIndex(currentStatus);
    if (currentIndex === -1) return false;
    return true;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'accepted': return '#3B82F6';
      case 'on_the_way': return '#06B6D4';
      case 'nearby': return '#14B8A6';
      case 'arrived': return '#22C55E';
      case 'in_progress': return '#F97316';
      case 'work_completed': return '#84CC16';
      case 'completed': return '#22C55E';
      default: return '#6B7280';
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.title}>Service Requests</Text>
        <TouchableOpacity onPress={refresh}>
          <Ionicons name="refresh" size={22} color="#6B7280" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsRow}>
        {(['pending', 'active', 'completed'] as TabKey[]).map((key) => (
          <TouchableOpacity
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tab, tab === key && styles.tabActive]}>
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>
              {key === 'active' ? 'IN PROGRESS' : key.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && <Text style={styles.helper}>Updating requests...</Text>}

      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={48} color="#D1D5DB" />
          <Text style={styles.emptyText}>No {tab} requests at the moment.</Text>
        </View>
      ) : (
        filtered.map((b) => (
          <TouchableOpacity
            key={b.id}
            activeOpacity={0.9}
            onPress={() => setSelected(b)}>
            <View style={styles.requestCard}>
              <View style={styles.requestHeader}>
                <Text style={styles.requestTitle}>{b.type}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(b.status) }]}>
                  <Text style={styles.statusBadgeText}>
                    {PHASE_LABELS[b.status as PhaseKey] || b.status}
                  </Text>
                </View>
              </View>
              
              <Text style={styles.requestMeta}>
                <Ionicons name="person-outline" size={12} /> {b.customer?.name || 'Customer'}
              </Text>
              <Text style={styles.requestMeta}>
                <Ionicons name="time-outline" size={12} /> {b.schedule || 'Schedule not specified'}
              </Text>
              <Text style={styles.requestMeta}>
                <Ionicons name="location-outline" size={12} /> {b.locationDescription || 'No location provided'}
              </Text>

              {tab === 'pending' && (() => {
                // Check if booking is assigned to another mechanic
                let mechanicEmail = null;
                if (b.mechanic) {
                  if (typeof b.mechanic === 'object') {
                    mechanicEmail = b.mechanic.email || b.mechanic?.email;
                  } else if (typeof b.mechanic === 'string') {
                    try {
                      const parsed = JSON.parse(b.mechanic);
                      mechanicEmail = parsed?.email;
                    } catch {
                      mechanicEmail = null;
                    }
                  }
                }
                
                const isAssignedToMe = mechanicEmail && 
                  mechanicEmail.toLowerCase() === mechanic.email.toLowerCase();
                const isAssignedToOther = mechanicEmail && !isAssignedToMe;
                const canAccept = !mechanicEmail || isAssignedToMe;
                
                return (
                  <View>
                    {isAssignedToOther && (
                      <View style={styles.assignedBadge}>
                        <Ionicons name="lock-closed-outline" size={12} color="#6B7280" />
                        <Text style={styles.assignedText}>Assigned to another mechanic</Text>
                      </View>
                    )}
                    {isAssignedToMe && (
                      <View style={[styles.assignedBadge, { backgroundColor: '#DCFCE7' }]}>
                        <Ionicons name="checkmark-circle-outline" size={12} color="#16A34A" />
                        <Text style={[styles.assignedText, { color: '#16A34A' }]}>Assigned to you</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={[
                        styles.acceptButton,
                        !canAccept && styles.acceptButtonDisabled
                      ]}
                      onPress={() => canAccept && handleAccept(b.id)}
                      disabled={!canAccept}>
                      <Text style={[
                        styles.acceptText,
                        !canAccept && styles.acceptTextDisabled
                      ]}>
                        {isAssignedToMe ? 'Already Accepted' : canAccept ? 'Accept Booking' : 'Already Taken'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })()}
            </View>
          </TouchableOpacity>
        ))
      )}

      {/* Booking Details Modal */}
      <Modal
        visible={!!selected}
        animationType="slide"
        onRequestClose={() => setSelected(null)}>
        <View style={styles.fullModal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Job Details</Text>
            <TouchableOpacity onPress={() => setSelected(null)}>
              <Ionicons name="close" size={22} color="#111827" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            {selected && (
              <>
                {/* Status */}
                <View style={[styles.statusCard, { backgroundColor: getStatusColor(selected.status) }]}>
                  <Ionicons name={PHASE_ICONS[selected.status as PhaseKey] as any} size={24} color="#fff" />
                  <Text style={styles.statusCardText}>
                    {PHASE_LABELS[selected.status as PhaseKey] || selected.status}
                  </Text>
                </View>

                {/* Customer Info */}
                <View style={styles.infoCard}>
                  <Text style={styles.infoCardTitle}>CUSTOMER</Text>
                  <Text style={styles.infoValue}>
                    {selected.customer?.name || 'Unknown customer'}
                  </Text>
                  {selected.customer?.phone && (
                    <Text style={styles.infoMeta}>📞 {selected.customer.phone}</Text>
                  )}
                  {selected.customer?.vehicle && (
                    <Text style={styles.infoMeta}>🚗 {selected.customer.vehicle}</Text>
                  )}
                </View>

                {/* Service Info */}
                <View style={styles.infoCard}>
                  <Text style={styles.infoCardTitle}>SERVICE DETAILS</Text>
                  <View style={styles.infoRow}>
                    <Ionicons name="construct-outline" size={16} color="#6B7280" />
                    <Text style={styles.infoRowText}>{selected.type}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={16} color="#6B7280" />
                    <Text style={styles.infoRowText}>{selected.schedule || 'Not specified'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={16} color="#6B7280" />
                    <Text style={styles.infoRowText}>{selected.locationDescription || 'No location'}</Text>
                  </View>
                  {selected.notes && (
                    <View style={styles.infoRow}>
                      <Ionicons name="document-text-outline" size={16} color="#6B7280" />
                      <Text style={styles.infoRowText}>{selected.notes}</Text>
                    </View>
                  )}
                </View>

                {/* Map */}
                {selected.customerLocation && (
                  <View style={styles.mapCard}>
                    <Text style={styles.infoCardTitle}>CUSTOMER LOCATION</Text>
                    <View style={styles.mapContainer}>
                      <MapView
                        style={styles.map}
                        initialRegion={{
                          latitude: selected.customerLocation.latitude,
                          longitude: selected.customerLocation.longitude,
                          latitudeDelta: 0.02,
                          longitudeDelta: 0.02,
                        }}>
                    <Marker
                      coordinate={selected.customerLocation}
                      title="Customer"
                    >
                      <View style={styles.customerMarker}>
                        <Ionicons name="location" size={28} color="#3b82f6" />
                      </View>
                    </Marker>
                    {mechanicLocation && (
                      <>
                        <Marker
                          coordinate={mechanicLocation}
                          title="You"
                        >
                          <View style={styles.mechanicMarker}>
                            <Ionicons name="location" size={28} color="#22c55e" />
                          </View>
                        </Marker>
                            <Polyline
                              coordinates={[mechanicLocation, selected.customerLocation]}
                              strokeColor="#22c55e"
                              strokeWidth={3}
                            />
                          </>
                        )}
                      </MapView>
                    </View>
                  </View>
                )}

                {/* Job Progress Control */}
                <View style={styles.infoCard}>
                  <Text style={styles.infoCardTitle}>JOB PROGRESS</Text>
                  <Text style={styles.progressHelper}>Tap the button below to update the job status</Text>
                  
                  {PHASE_ORDER.slice(1).map((statusKey, index) => {
                    const currentPhaseIndex = getPhaseIndex(normalizeStatus(selected.status));
                    const phaseIndex = index + 1; // +1 because we sliced off 'pending'
                    const isDone = phaseIndex < currentPhaseIndex;
                    const isActive = phaseIndex === currentPhaseIndex;
                    return (
                      <View key={statusKey} style={styles.phaseRow}>
                        <View
                          style={[
                            styles.phaseDot,
                            isDone && styles.phaseDotDone,
                            isActive && [styles.phaseDotActive, { backgroundColor: getStatusColor(statusKey) }],
                          ]}>
                          <Ionicons
                            name={isDone ? 'checkmark' : (PHASE_ICONS[statusKey] as any)}
                            size={12}
                            color={isDone || isActive ? '#fff' : '#9CA3AF'}
                          />
                        </View>
                        <Text
                          style={[
                            styles.phaseText,
                            isDone && styles.phaseTextDone,
                            isActive && styles.phaseTextActive,
                          ]}>
                          {PHASE_LABELS[statusKey]}
                        </Text>
                        {isActive && (
                          <View style={[styles.currentTag, { backgroundColor: getStatusColor(statusKey) }]}>
                            <Text style={styles.currentTagText}>Current</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>

                {/* Action Button */}
                <TouchableOpacity
                  style={[
                    styles.phaseButton,
                    (!canAdvance() || advancing) && styles.phaseButtonDisabled,
                  ]}
                  disabled={!canAdvance() || advancing}
                  onPress={handleAdvancePhase}>
                  <Text
                    style={[
                      styles.phaseButtonText,
                      (!canAdvance() || advancing) && styles.phaseButtonTextDisabled,
                    ]}>
                    {advancing ? 'Updating...' : getNextPhaseLabel()}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Earnings Modal */}
      <Modal
        visible={showEarningsModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowEarningsModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.earningsModal}>
            <Text style={styles.earningsModalTitle}>Record Earnings</Text>
            <Text style={styles.earningsModalSubtitle}>
              Enter the amount you received for this job
            </Text>
            
            <TextInput
              style={styles.earningsInput}
              placeholder="Enter amount (₱)"
              keyboardType="numeric"
              value={earningsAmount}
              onChangeText={setEarningsAmount}
            />
            
            <TextInput
              style={[styles.earningsInput, styles.earningsNotesInput]}
              placeholder="Description (optional)"
              multiline
              value={earningsDescription}
              onChangeText={setEarningsDescription}
            />
            
            <View style={styles.earningsModalButtons}>
              <TouchableOpacity
                style={styles.earningsCancelButton}
                onPress={() => setShowEarningsModal(false)}>
                <Text style={styles.earningsCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.earningsConfirmButton}
                onPress={handleRecordEarnings}>
                <Text style={styles.earningsConfirmText}>Complete Job</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    marginBottom: 12,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#111827',
  },
  helper: {
    marginTop: 8,
    fontSize: 13,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9CA3AF',
  },
  requestCard: {
    padding: 14,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 10,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  requestTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  requestMeta: {
    marginTop: 4,
    fontSize: 13,
    color: '#6B7280',
  },
  acceptButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: '#22C55E',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  acceptButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  acceptText: {
    color: '#022C22',
    fontSize: 14,
    fontWeight: '600',
  },
  acceptTextDisabled: {
    color: '#6B7280',
  },
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    gap: 6,
  },
  assignedText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  fullModal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalContent: {
    paddingBottom: 24,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 10,
  },
  statusCardText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  infoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  infoCardTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  infoValue: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
  },
  infoMeta: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 10,
  },
  infoRowText: {
    fontSize: 14,
    color: '#111827',
    flex: 1,
  },
  mapCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  mapContainer: {
    height: 180,
    borderRadius: 10,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  customerMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mechanicMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressHelper: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 14,
  },
  phaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  phaseDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseDotDone: {
    backgroundColor: '#22C55E',
  },
  phaseDotActive: {
    backgroundColor: '#3B82F6',
  },
  phaseText: {
    fontSize: 14,
    color: '#9CA3AF',
    flex: 1,
  },
  phaseTextDone: {
    color: '#16A34A',
  },
  phaseTextActive: {
    color: '#111827',
    fontWeight: '600',
  },
  currentTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  currentTagText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  phaseButton: {
    marginTop: 8,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
  },
  phaseButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  phaseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  phaseButtonTextDisabled: {
    color: '#9CA3AF',
  },
  // Earnings Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  earningsModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 340,
  },
  earningsModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  earningsModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  earningsInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  earningsNotesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  earningsModalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  earningsCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  earningsCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  earningsConfirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#22C55E',
    alignItems: 'center',
  },
  earningsConfirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
