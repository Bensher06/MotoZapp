import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  StatusBar,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useBookings, STATUS_LABELS } from '../contexts/BookingContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useCart } from '../contexts/CartContext';
import { useTheme } from '../contexts/ThemeContext';
import { 
  insertMechanicReview, 
  updateMechanicAverageRating 
} from '../utils/supabaseRest';

// Status groups for display
const ACTIVE_STATUSES = ['pending', 'accepted', 'quoted', 'approved', 'on_the_way', 'nearby', 'arrived', 'in_progress', 'work_completed'];
const COMPLETED_STATUSES = ['completed'];
const CANCELLED_STATUSES = ['cancelled', 'rejected'];

// Rating/Review component for a history item
function HistoryItemRating({ item, colors, user, addSuccess }) {
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitReview = async () => {
    if (!item.mechanic?.email) {
      Alert.alert('Error', 'No mechanic assigned to this booking');
      return;
    }
    if (rating === 0) {
      Alert.alert('Rating Required', 'Please select a star rating before submitting');
      return;
    }

    setSubmitting(true);
    try {
      await insertMechanicReview({
        mechanic_email: item.mechanic.email,
        customer_email: user?.email || '',
        customer_name: user?.fullName || 'Customer',
        rating: rating,
        comment: reviewText,
        booking_id: item.id,
      });
      
      await updateMechanicAverageRating(item.mechanic.email);
      
      setSubmitted(true);
      addSuccess('Review submitted successfully!');
    } catch (error) {
      console.warn('Failed to submit review', error);
      Alert.alert('Error', 'Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Only show rating UI if there's a mechanic and booking is completed
  if (!item.mechanic || item.status !== 'completed') {
    return null;
  }

  if (submitted) {
    return (
      <View style={ratingStyles.submittedContainer}>
        <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
        <Text style={[ratingStyles.submittedText, { color: colors.textSecondary }]}>
          Review submitted! Thank you.
        </Text>
      </View>
    );
  }

  return (
    <View style={ratingStyles.container}>
      <Text style={[ratingStyles.label, { color: colors.textSecondary }]}>
        Rate {item.mechanic.name || 'this mechanic'}
      </Text>
      
      <View style={ratingStyles.starsRow}>
        {[1, 2, 3, 4, 5].map((value) => (
          <TouchableOpacity
            key={value}
            onPress={() => setRating(value)}
            style={ratingStyles.starButton}
            activeOpacity={0.7}
          >
            <Ionicons
              name={value <= rating ? 'star' : 'star-outline'}
              size={24}
              color={value <= rating ? '#facc15' : '#6b7280'}
            />
          </TouchableOpacity>
        ))}
        {rating > 0 && (
          <Text style={[ratingStyles.ratingValue, { color: colors.textMuted }]}>
            {rating}/5
          </Text>
        )}
      </View>

      <TextInput
        style={[
          ratingStyles.reviewInput,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="Write a review (optional)..."
        placeholderTextColor="#6b7280"
        value={reviewText}
        onChangeText={setReviewText}
        multiline
        numberOfLines={2}
      />

      <TouchableOpacity
        style={[
          ratingStyles.submitButton,
          submitting && ratingStyles.submitButtonDisabled,
        ]}
        onPress={handleSubmitReview}
        disabled={submitting}
        activeOpacity={0.8}
      >
        <Text style={ratingStyles.submitButtonText}>
          {submitting ? 'Submitting...' : 'Submit Review'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const ratingStyles = StyleSheet.create({
  container: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  starButton: {
    marginRight: 6,
    padding: 2,
  },
  ratingValue: {
    marginLeft: 8,
    fontSize: 13,
    fontWeight: '500',
  },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    minHeight: 50,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: '#22c55e',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  submitButtonDisabled: {
    backgroundColor: '#6b7280',
  },
  submitButtonText: {
    color: '#022c22',
    fontSize: 13,
    fontWeight: '700',
  },
  submittedContainer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    flexDirection: 'row',
    alignItems: 'center',
  },
  submittedText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '500',
  },
});

export default function DashboardScreen() {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const { bookings, cancelBooking, deleteBooking } = useBookings();
  const { addSuccess } = useNotifications();
  const { items, total } = useCart();
  const { colors } = useTheme();
  const topPad =
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 20;

  const stats = useMemo(() => {
    const active = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status)).length;
    const completed = bookings.filter((b) => COMPLETED_STATUSES.includes(b.status)).length;
    const cancelled = bookings.filter((b) => CANCELLED_STATUSES.includes(b.status)).length;
    return { active, completed, cancelled };
  }, [bookings]);

  // Get active booking (in progress)
  const activeBooking = useMemo(() => {
    const inProgressStatuses = ['accepted', 'quoted', 'approved', 'on_the_way', 'nearby', 'arrived', 'in_progress', 'work_completed'];
    return bookings.find((b) => inProgressStatuses.includes(b.status)) || null;
  }, [bookings]);

  // Completed bookings for history (with reviews)
  // Exclude bookings that are hidden from history
  const history = useMemo(
    () => bookings.filter((b) => b.status === 'completed' && !b.hidden_from_history),
    [bookings],
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'accepted': return '#3B82F6';
      case 'quoted': return '#8B5CF6';
      case 'approved': return '#10B981';
      case 'on_the_way': return '#06B6D4';
      case 'nearby': return '#14B8A6';
      case 'arrived': return '#22C55E';
      case 'in_progress': return '#F97316';
      case 'work_completed': return '#84CC16';
      case 'completed': return '#22C55E';
      default: return '#6B7280';
    }
  };

  const renderHeader = () => (
    <View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Dashboard</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Welcome back, {user?.fullName || user?.email || 'MotoZapp user'}.
      </Text>

      {/* Stats Row */}
      <View style={styles.row}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>
            Active
          </Text>
          <Text style={[styles.cardValue, { color: colors.textPrimary }]}>
            {stats.active}
          </Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>
            Completed
          </Text>
          <Text style={[styles.cardValue, { color: colors.textPrimary }]}>
            {stats.completed}
          </Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>
            Cancelled
          </Text>
          <Text style={[styles.cardValue, { color: colors.textPrimary }]}>
            {stats.cancelled}
          </Text>
        </View>
      </View>

      {/* Active Booking Card */}
      {activeBooking && (
        <TouchableOpacity
          style={[styles.activeBookingCard, { backgroundColor: colors.surface }]}
          onPress={() => navigation.navigate('BookingTracking', { bookingId: activeBooking.id })}
          activeOpacity={0.9}
        >
          <View style={styles.activeBookingHeader}>
            <View style={styles.activeBookingLeft}>
              <View style={[styles.pulsingDot, { backgroundColor: getStatusColor(activeBooking.status) }]} />
              <Text style={[styles.activeBookingLabel, { color: colors.textSecondary }]}>
                ACTIVE BOOKING
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          
          <Text style={[styles.activeBookingType, { color: colors.textPrimary }]}>
            {activeBooking.type}
          </Text>
          
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(activeBooking.status) }]}>
            <Text style={styles.statusBadgeText}>
              {STATUS_LABELS[activeBooking.status] || activeBooking.status}
            </Text>
          </View>
          
          {activeBooking.mechanic && (
            <View style={styles.mechanicRow}>
              <Ionicons name="person" size={14} color={colors.textMuted} />
              <Text style={[styles.mechanicName, { color: colors.textMuted }]}>
                {activeBooking.mechanic.name || 'Mechanic assigned'}
              </Text>
            </View>
          )}
          
          {activeBooking.quotedPrice && (
            <Text style={styles.quotedPrice}>
              Quoted: ₱{activeBooking.quotedPrice.toLocaleString()}
            </Text>
          )}
          
          <Text style={[styles.tapToTrack, { color: colors.primary }]}>
            Tap to view details & chat →
          </Text>
        </TouchableOpacity>
      )}

      {/* Pending Bookings */}
      {bookings.filter(b => b.status === 'pending').length > 0 && (
        <View style={styles.pendingSection}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Pending Bookings
          </Text>
          {bookings.filter(b => b.status === 'pending').map((booking) => (
            <View
              key={booking.id}
              style={[styles.pendingCard, { backgroundColor: colors.surface }]}
            >
              <View style={styles.pendingHeader}>
                <Text style={[styles.pendingType, { color: colors.textPrimary }]}>
                  {booking.type}
                </Text>
                <TouchableOpacity
                  onPress={() => cancelBooking(booking.id)}
                  style={styles.cancelPending}
                >
                  <Ionicons name="close" size={18} color="#f97316" />
                </TouchableOpacity>
              </View>
              <Text style={[styles.pendingMeta, { color: colors.textMuted }]}>
                {booking.schedule} • {booking.locationDescription}
              </Text>
              <View style={[styles.pendingStatus, { backgroundColor: '#F59E0B20' }]}>
                <Ionicons name="time-outline" size={14} color="#F59E0B" />
                <Text style={styles.pendingStatusText}>Waiting for mechanic...</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Cart Summary */}
      <TouchableOpacity
        style={[styles.cartSummary, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => navigation.navigate('Cart')}
        activeOpacity={0.7}
      >
        <View style={styles.cartSummaryHeader}>
          <Ionicons name="cart-outline" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Cart Summary
          </Text>
        </View>
        <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
          {items.length} item(s) in cart • ₱{total.toLocaleString()}
        </Text>
        {items.length > 0 && (
          <View style={styles.viewCartButton}>
            <Text style={[styles.viewCartText, { color: colors.primary }]}>
              View Cart
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </View>
        )}
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginBottom: 8 }]}>
        Completed Bookings
      </Text>
    </View>
  );

  const renderFooter = () => (
    <TouchableOpacity
      style={[styles.logoutButton, { backgroundColor: colors.danger }]}
      onPress={logout}
    >
      <Text style={styles.logoutText}>Log out</Text>
    </TouchableOpacity>
  );

  return (
    <FlatList
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad }]}
      data={history}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={renderHeader}
      ListFooterComponent={renderFooter}
      ListEmptyComponent={
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          No completed bookings yet.
        </Text>
      }
      renderItem={({ item }) => {
        const handleDelete = () => {
          Alert.alert(
            'Remove from History?',
            'This booking will be removed from your history but will remain in the system. You can still access it if needed.',
            [
              {
                text: 'Cancel',
                style: 'cancel',
              },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await deleteBooking(item.id);
                    addSuccess('Booking removed from history');
                  } catch (error) {
                    console.error('Failed to remove booking from history:', error);
                    Alert.alert('Error', 'Failed to remove booking from history. Please try again.');
                  }
                },
              },
            ]
          );
        };

        return (
          <View
            style={[
              styles.bookingCard,
              { backgroundColor: colors.surface },
            ]}
          >
            <View style={styles.bookingCardHeader}>
              <TouchableOpacity
                style={styles.bookingCardContent}
                activeOpacity={0.9}
                onPress={() => {
                  if (item.mechanic) {
                    navigation.navigate('MechanicPublicProfile', {
                      mechanic: item.mechanic,
                      customerLocation: item.customerLocation || null,
                    });
                  }
                }}
              >
                <Text style={[styles.bookingTitle, { color: colors.textPrimary }]}>
                  {item.type} • {item.shop?.name || 'Any shop'}
                </Text>
                <Text style={[styles.bookingMeta, { color: colors.textMuted }]}>
                  {item.mechanic?.name || 'Any mechanic'} • {item.schedule}
                </Text>
                <Text style={[styles.bookingMeta, { color: colors.textMuted }]}>
                  {item.locationDescription}
                </Text>
                <View style={styles.bookingFooter}>
                  <View style={[styles.completedBadge]}>
                    <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
                    <Text style={styles.completedText}>Completed</Text>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Delete Button */}
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={handleDelete}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={24} color="#ef4444" />
              </TouchableOpacity>
            </View>

            {/* Rating & Review Section */}
            <HistoryItemRating 
              item={item} 
              colors={colors} 
              user={user} 
              addSuccess={addSuccess} 
            />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    color: '#e5e7eb',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginRight: 8,
  },
  cardLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 4,
  },
  cardValue: {
    color: 'white',
    fontWeight: '700',
    fontSize: 18,
  },
  // Active Booking Card
  activeBookingCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#22c55e',
  },
  activeBookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  activeBookingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  activeBookingLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  activeBookingType: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  mechanicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  mechanicName: {
    marginLeft: 6,
    fontSize: 13,
  },
  quotedPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#22c55e',
    marginBottom: 4,
  },
  tapToTrack: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
  },
  // Pending Section
  pendingSection: {
    marginBottom: 16,
  },
  pendingCard: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  pendingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pendingType: {
    fontSize: 15,
    fontWeight: '600',
  },
  cancelPending: {
    padding: 4,
  },
  pendingMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  pendingStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  pendingStatusText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '500',
    color: '#F59E0B',
  },
  section: {
    backgroundColor: '#020617',
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#e5e7eb',
    fontWeight: '600',
    marginBottom: 8,
    fontSize: 16,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 13,
    marginBottom: 20,
  },
  summaryText: {
    color: '#e5e7eb',
    fontSize: 13,
    marginTop: 4,
  },
  cartSummary: {
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  cartSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  viewCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 4,
  },
  viewCartText: {
    fontSize: 13,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: 20,
    marginBottom: 24,
    alignSelf: 'stretch',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  // Booking card styles
  bookingCard: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    position: 'relative',
  },
  bookingCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bookingCardContent: {
    flex: 1,
  },
  bookingTitle: {
    color: 'white',
    fontWeight: '600',
  },
  bookingMeta: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2,
  },
  bookingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  completedText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#22c55e',
    fontWeight: '500',
  },
  deleteButton: {
    padding: 4,
    marginLeft: 8,
    alignSelf: 'flex-start',
  },
});
