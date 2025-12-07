import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  Linking,
  Animated,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useBookings, STATUS_LABELS } from '../contexts/BookingContext';
import { useTheme } from '../contexts/ThemeContext';

const PHASE_ORDER = [
  'pending',
  'accepted',
  'on_the_way',
  'nearby',
  'arrived',
  'in_progress',
  'work_completed',
  'completed',
];

const PHASE_ICONS = {
  pending: 'time-outline',
  accepted: 'checkmark-circle-outline',
  on_the_way: 'car-outline',
  nearby: 'location-outline',
  arrived: 'flag-outline',
  in_progress: 'construct-outline',
  work_completed: 'checkmark-done-outline',
  completed: 'trophy-outline',
};

const getStatusColor = (status) => {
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

export default function BookingTrackingScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { bookings, cancelBooking } = useBookings();
  
  const bookingId = route.params?.bookingId;
  const [booking, setBooking] = useState(null);
  const [showStatusBanner, setShowStatusBanner] = useState(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bannerOpacity = useRef(new Animated.Value(1)).current;
  
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 12;

  // Pulse animation for pending state
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Find booking from context
  useEffect(() => {
    if (bookingId) {
      const found = bookings.find((b) => b.id === bookingId);
      setBooking(found || null);
    }
  }, [bookingId, bookings]);

  // Auto-hide status banner after 5 seconds when mechanic accepts
  useEffect(() => {
    if (booking?.status === 'accepted' && showStatusBanner) {
      const timer = setTimeout(() => {
        Animated.timing(bannerOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          setShowStatusBanner(false);
        });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [booking?.status, showStatusBanner]);

  // Reset banner visibility when status changes
  useEffect(() => {
    if (booking?.status && booking.status !== 'accepted') {
      setShowStatusBanner(true);
      bannerOpacity.setValue(1);
    }
  }, [booking?.status]);

  const getPhaseIndex = (status) => {
    const idx = PHASE_ORDER.indexOf(status);
    return idx >= 0 ? idx : 0;
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            await cancelBooking(booking.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleCallMechanic = () => {
    if (booking?.mechanic?.phone) {
      Linking.openURL(`tel:${booking.mechanic.phone}`);
    }
  };

  const handleEmailMechanic = () => {
    if (booking?.mechanic?.email) {
      Linking.openURL(`mailto:${booking.mechanic.email}`);
    }
  };

  // Loading state
  if (!booking) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.centered, { paddingTop: topPad }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading booking...
          </Text>
        </View>
      </View>
    );
  }

  const currentPhaseIndex = getPhaseIndex(booking.status);
  const isPending = booking.status === 'pending';
  const isActive = !['completed', 'cancelled', 'rejected'].includes(booking.status);
  const showMap = booking.mechanic && booking.customerLocation;

  // PENDING STATE - Waiting for mechanic
  if (isPending) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingTop: topPad }]}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Booking Request
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Pending Animation Card */}
          <View style={[styles.pendingCard, { backgroundColor: colors.surface }]}>
            <Animated.View style={[styles.pendingIconContainer, { transform: [{ scale: pulseAnim }] }]}>
              <View style={styles.pendingIconOuter}>
                <Ionicons name="time" size={48} color="#F59E0B" />
              </View>
            </Animated.View>
            
            <Text style={[styles.pendingTitle, { color: colors.textPrimary }]}>
              Waiting for a Mechanic
            </Text>
            <Text style={[styles.pendingSubtitle, { color: colors.textMuted }]}>
              Your booking request has been sent to nearby mechanics. You'll be notified when someone accepts.
            </Text>

            <View style={styles.pendingDivider} />

            {/* Service Details */}
            <View style={styles.detailRow}>
              <Ionicons name="construct-outline" size={18} color={colors.textMuted} />
              <Text style={[styles.detailText, { color: colors.textPrimary }]}>
                {booking.type}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={18} color={colors.textMuted} />
              <Text style={[styles.detailText, { color: colors.textPrimary }]}>
                {booking.schedule}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={18} color={colors.textMuted} />
              <Text style={[styles.detailText, { color: colors.textPrimary }]}>
                {booking.locationDescription}
              </Text>
            </View>
            {booking.notes && (
              <View style={styles.detailRow}>
                <Ionicons name="document-text-outline" size={18} color={colors.textMuted} />
                <Text style={[styles.detailText, { color: colors.textPrimary }]}>
                  {booking.notes}
                </Text>
              </View>
            )}
          </View>

          {/* Cancel Button */}
          <TouchableOpacity
            style={[styles.cancelButtonLarge, { borderColor: '#ef4444' }]}
            onPress={handleCancel}
          >
            <Ionicons name="close-circle-outline" size={20} color="#ef4444" />
            <Text style={styles.cancelButtonLargeText}>Cancel Request</Text>
          </TouchableOpacity>

          {/* Tip */}
          <View style={[styles.tipCard, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
            <Ionicons name="bulb-outline" size={20} color="#3b82f6" />
            <Text style={[styles.tipText, { color: '#3b82f6' }]}>
              Tip: You can go back to the app anytime. We'll send you a notification when a mechanic accepts.
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ACTIVE STATE - Mechanic accepted
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingTop: topPad }]}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Booking Details
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Status Banner - Auto hides after 5 seconds for 'accepted' */}
        {showStatusBanner && (
          <Animated.View 
            style={[
              styles.statusBanner, 
              { backgroundColor: getStatusColor(booking.status), opacity: bannerOpacity }
            ]}
          >
            <Ionicons name={PHASE_ICONS[booking.status]} size={20} color="#fff" />
            <Text style={styles.statusBannerText}>
              {STATUS_LABELS[booking.status] || booking.status}
            </Text>
          </Animated.View>
        )}

        {/* Mechanic Profile Card */}
        {booking.mechanic && (
          <View style={[styles.mechanicCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              YOUR MECHANIC
            </Text>
            
            <View style={styles.mechanicHeader}>
              <View style={styles.mechanicAvatarLarge}>
                <Ionicons name="person" size={32} color={colors.textMuted} />
              </View>
              <View style={styles.mechanicInfo}>
                <Text style={[styles.mechanicName, { color: colors.textPrimary }]}>
                  {booking.mechanic.name || 'Mechanic'}
                </Text>
                {booking.mechanic.rating > 0 && (
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={16} color="#facc15" />
                    <Text style={[styles.ratingText, { color: colors.textMuted }]}>
                      {booking.mechanic.rating.toFixed(1)} rating
                    </Text>
                    {booking.mechanic.jobsDone > 0 && (
                      <Text style={[styles.jobsText, { color: colors.textMuted }]}>
                        • {booking.mechanic.jobsDone} jobs
                      </Text>
                    )}
                  </View>
                )}
              </View>
            </View>

            {/* Contact Details */}
            <View style={styles.contactSection}>
              {booking.mechanic.phone && (
                <View style={styles.contactRow}>
                  <Ionicons name="call-outline" size={18} color={colors.textMuted} />
                  <Text style={[styles.contactText, { color: colors.textPrimary }]}>
                    {booking.mechanic.phone}
                  </Text>
                </View>
              )}
              {booking.mechanic.email && (
                <View style={styles.contactRow}>
                  <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
                  <Text style={[styles.contactText, { color: colors.textPrimary }]}>
                    {booking.mechanic.email}
                  </Text>
                </View>
              )}
              {booking.mechanic.skills?.length > 0 && (
                <View style={styles.contactRow}>
                  <Ionicons name="construct-outline" size={18} color={colors.textMuted} />
                  <Text style={[styles.contactText, { color: colors.textPrimary }]}>
                    Specialty: {booking.mechanic.skills.join(', ')}
                  </Text>
                </View>
              )}
              {booking.mechanic.experience && (
                <View style={styles.contactRow}>
                  <Ionicons name="ribbon-outline" size={18} color={colors.textMuted} />
                  <Text style={[styles.contactText, { color: colors.textPrimary }]}>
                    Experience: {booking.mechanic.experience}
                  </Text>
                </View>
              )}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              {booking.mechanic.phone && (
                <TouchableOpacity
                  style={styles.callButton}
                  onPress={handleCallMechanic}
                >
                  <Ionicons name="call" size={18} color="#fff" />
                  <Text style={styles.callButtonText}>Call</Text>
                </TouchableOpacity>
              )}
              {booking.mechanic.email && (
                <TouchableOpacity
                  style={[styles.emailButton, { backgroundColor: colors.primary }]}
                  onPress={handleEmailMechanic}
                >
                  <Ionicons name="mail" size={18} color="#fff" />
                  <Text style={styles.emailButtonText}>Email</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Service Details Card */}
        <View style={[styles.serviceCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            SERVICE DETAILS
          </Text>
          <View style={styles.serviceRow}>
            <Ionicons name="construct" size={18} color={colors.textMuted} />
            <Text style={[styles.serviceText, { color: colors.textPrimary }]}>
              {booking.type}
            </Text>
          </View>
          <View style={styles.serviceRow}>
            <Ionicons name="time" size={18} color={colors.textMuted} />
            <Text style={[styles.serviceText, { color: colors.textPrimary }]}>
              {booking.schedule}
            </Text>
          </View>
          <View style={styles.serviceRow}>
            <Ionicons name="location" size={18} color={colors.textMuted} />
            <Text style={[styles.serviceText, { color: colors.textPrimary }]}>
              {booking.locationDescription}
            </Text>
          </View>
          {booking.notes && (
            <View style={styles.serviceRow}>
              <Ionicons name="document-text" size={18} color={colors.textMuted} />
              <Text style={[styles.serviceText, { color: colors.textPrimary }]}>
                {booking.notes}
              </Text>
            </View>
          )}
        </View>

        {/* Live GPS Map - Mechanic Location */}
        {showMap && (
          <View style={[styles.mapCard, { backgroundColor: colors.surface }]}>
            <View style={styles.mapHeader}>
              <Ionicons name="navigate" size={18} color="#22c55e" />
              <Text style={[styles.mapTitle, { color: colors.textPrimary }]}>
                Live Mechanic Location
              </Text>
            </View>
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: booking.customerLocation.latitude,
                  longitude: booking.customerLocation.longitude,
                  latitudeDelta: 0.02,
                  longitudeDelta: 0.02,
                }}
              >
                {/* Customer Location */}
                <Marker
                  coordinate={booking.customerLocation}
                  title="Your Location"
                >
                  <View style={styles.customerMarker}>
                    <Ionicons name="location" size={24} color="#3b82f6" />
                  </View>
                </Marker>
                
                {/* Mechanic Location */}
                {booking.mechanic?.latitude && booking.mechanic?.longitude && (
                  <>
                    <Marker
                      coordinate={{
                        latitude: booking.mechanic.latitude,
                        longitude: booking.mechanic.longitude,
                      }}
                      title="Mechanic"
                    >
                      <View style={styles.mechanicMarker}>
                        <Ionicons name="location" size={24} color="#22c55e" />
                      </View>
                    </Marker>
                    <Polyline
                      coordinates={[
                        { latitude: booking.mechanic.latitude, longitude: booking.mechanic.longitude },
                        booking.customerLocation,
                      ]}
                      strokeColor="#22c55e"
                      strokeWidth={3}
                      lineDashPattern={[5, 5]}
                    />
                  </>
                )}
              </MapView>
            </View>
            <View style={styles.mapLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#3b82f6' }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>Your Location</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#22c55e' }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>Mechanic</Text>
              </View>
            </View>
          </View>
        )}

        {/* Job Progress Timeline */}
        <View style={[styles.progressCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            JOB PROGRESS
          </Text>
          <Text style={[styles.progressNote, { color: colors.textMuted }]}>
            Progress is updated by your mechanic
          </Text>
          
          {PHASE_ORDER.slice(1).map((phase, index) => {
            const adjustedIndex = index + 1;
            const isDone = adjustedIndex < currentPhaseIndex;
            const isCurrent = adjustedIndex === currentPhaseIndex;

            return (
              <View key={phase} style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <View
                    style={[
                      styles.timelineDot,
                      isDone && styles.timelineDotDone,
                      isCurrent && [styles.timelineDotCurrent, { backgroundColor: getStatusColor(phase) }],
                    ]}
                  >
                    <Ionicons
                      name={isDone ? 'checkmark' : PHASE_ICONS[phase]}
                      size={14}
                      color={isDone || isCurrent ? '#fff' : colors.textMuted}
                    />
                  </View>
                  {index < PHASE_ORDER.length - 2 && (
                    <View
                      style={[
                        styles.timelineLine,
                        isDone && styles.timelineLineDone,
                      ]}
                    />
                  )}
                </View>
                <View style={styles.timelineContent}>
                  <Text
                    style={[
                      styles.timelineText,
                      { color: isDone || isCurrent ? colors.textPrimary : colors.textMuted },
                      isCurrent && styles.timelineTextCurrent,
                    ]}
                  >
                    {STATUS_LABELS[phase]}
                  </Text>
                  {isCurrent && (
                    <View style={[styles.currentBadge, { backgroundColor: getStatusColor(phase) }]}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Cancel Button - only show for early stages */}
        {isActive && ['accepted'].includes(booking.status) && (
          <TouchableOpacity
            style={[styles.cancelButtonSmall, { borderColor: '#ef4444' }]}
            onPress={handleCancel}
          >
            <Ionicons name="close-circle-outline" size={18} color="#ef4444" />
            <Text style={[styles.cancelButtonSmallText, { color: '#ef4444' }]}>
              Cancel Booking
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  
  // Status Banner
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  statusBannerText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Pending State
  pendingCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  pendingIconContainer: {
    marginBottom: 16,
  },
  pendingIconOuter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  pendingSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  pendingDivider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 12,
    gap: 12,
  },
  detailText: {
    fontSize: 14,
    flex: 1,
  },
  cancelButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 16,
    gap: 8,
  },
  cancelButtonLargeText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },

  // Mechanic Card
  mechanicCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  mechanicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  mechanicAvatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  mechanicInfo: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 13,
    marginLeft: 4,
  },
  jobsText: {
    fontSize: 13,
    marginLeft: 4,
  },
  contactSection: {
    marginBottom: 16,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  contactText: {
    fontSize: 14,
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  callButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#22c55e',
    borderRadius: 10,
    paddingVertical: 12,
    gap: 8,
  },
  callButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emailButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingVertical: 12,
    gap: 8,
  },
  emailButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Service Card
  serviceCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 10,
  },
  serviceText: {
    fontSize: 14,
    flex: 1,
  },

  // Map Card
  mapCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  mapTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  mapContainer: {
    height: 200,
    borderRadius: 12,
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
  mapLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
  },

  // Progress Card
  progressCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  progressNote: {
    fontSize: 12,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: 14,
  },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotDone: {
    backgroundColor: '#22c55e',
  },
  timelineDotCurrent: {
    backgroundColor: '#3b82f6',
  },
  timelineLine: {
    width: 2,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 2,
  },
  timelineLineDone: {
    backgroundColor: '#22c55e',
  },
  timelineContent: {
    flex: 1,
    paddingTop: 6,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timelineText: {
    fontSize: 14,
  },
  timelineTextCurrent: {
    fontWeight: '700',
  },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  currentBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },

  // Cancel Button Small
  cancelButtonSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 4,
    gap: 8,
  },
  cancelButtonSmallText: {
    fontWeight: '600',
    fontSize: 14,
  },
});
