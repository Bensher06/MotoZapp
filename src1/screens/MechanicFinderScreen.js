import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Pressable,
  TextInput,
  Platform,
  StatusBar,
  RefreshControl,
  Image,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { getAllMechanics } from '../utils/supabaseRest';
import { useBookings } from '../contexts/BookingContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';

export default function MechanicFinderScreen() {
  const navigation = useNavigation();
  const { createBooking } = useBookings();
  const { addSuccess, addError } = useNotifications();
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState(null);
  const [locError, setLocError] = useState(null);
  const [mechanics, setMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [requestingMechanicId, setRequestingMechanicId] = useState(null);

  // Fetch mechanics from database
  const fetchMechanics = useCallback(async () => {
    try {
      const data = await getAllMechanics();
      
      // Map database fields to component-friendly format
      // Use email as unique identifier to prevent duplicates
      const mechanicsMap = new Map();
      
      data.forEach((row) => {
        // Use email as the primary unique key
        const uniqueKey = row.email || row.id;
        if (!uniqueKey) return; // Skip entries without identifier
        
        // Only add if not already in map (prevents duplicates)
        if (!mechanicsMap.has(uniqueKey)) {
          mechanicsMap.set(uniqueKey, {
            id: uniqueKey, // Use consistent unique ID
            name: row.full_name || row.name || 'Unknown Mechanic',
            email: row.email,
            phone: row.phone,
            isOnline: row.is_online === true,
            latitude: row.latitude,
            longitude: row.longitude,
            lastOnlineAt: row.last_online_at,
            rating: row.rating || 0,
            totalJobs: row.total_jobs || 0,
            skills: row.specialty
              ? String(row.specialty).split(',').map((s) => s.trim()).filter(Boolean)
              : [],
            experience: row.experience || '',
            avatarUrl: row.avatar_url,
          });
        }
      });
      
      // Convert map back to array and replace state completely
      const uniqueMechanics = Array.from(mechanicsMap.values());
      setMechanics(uniqueMechanics);
    } catch (error) {
      console.warn('Failed to fetch mechanics:', error);
      addError('Failed to load mechanics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addError]);

  // Initial load and refresh on screen focus
  useFocusEffect(
    useCallback(() => {
      fetchMechanics();
    }, [fetchMechanics])
  );

  // Get user's current location
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocError('Location permission was denied.');
          return;
        }
        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setRegion({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      } catch (e) {
        console.warn('Failed to get location', e);
        setLocError('Unable to fetch current location.');
      }
    })();
  }, []);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMechanics();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchMechanics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mechanics;
    return mechanics.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q)),
    );
  }, [query, mechanics]);

  const onlineMechanics = useMemo(
    () => filtered.filter((m) => m.isOnline),
    [filtered],
  );

  const offlineMechanics = useMemo(
    () => filtered.filter((m) => !m.isOnline),
    [filtered],
  );

  const recentMechanics = useMemo(() => {
    const now = Date.now();
    const windowMs = 5 * 60 * 1000; // 5 minutes
    return filtered.filter((m) => {
      if (m.isOnline) return false;
      if (!m.lastOnlineAt) return false;
      const last = new Date(m.lastOnlineAt).getTime();
      return Number.isFinite(last) && now - last <= windowMs;
    });
  }, [filtered]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMechanics();
  }, [fetchMechanics]);

  const handleRequest = async (mechanic) => {
    if (!mechanic || !mechanic.email) {
      addError('Invalid mechanic selected');
      return;
    }

    if (isCreating) return; // Prevent multiple requests

    try {
      setIsCreating(true);
      setRequestingMechanicId(mechanic.id);
      
      // Get customer location for the booking
      let customerLocation = null;
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          customerLocation = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
        }
      } catch (e) {
        console.warn('Failed to get customer location for booking', e);
      }

      // Create booking assigned to the specific mechanic
      const booking = await createBooking({
        mechanic: {
          name: mechanic.name,
          email: mechanic.email,
          phone: mechanic.phone,
          avatarUrl: mechanic.avatarUrl,
          rating: mechanic.rating,
          jobsDone: mechanic.totalJobs,
          skills: mechanic.skills,
          experience: mechanic.experience,
        },
        type: 'On-call emergency',
        schedule: new Date().toISOString(),
        notes: `Request sent directly to ${mechanic.name}`,
        locationDescription: 'Requested from Mechanic Finder',
        customerLocation,
      });
      
      addSuccess(`Request sent to ${mechanic.name}!`);
      
      // Navigate to the tracking screen with the new booking ID
      navigation.navigate('BookingTracking', { bookingId: booking.id });
    } catch (error) {
      console.warn('Failed to create booking:', error);
      addError('Failed to send request. Please try again.');
    } finally {
      setIsCreating(false);
      setRequestingMechanicId(null);
    }
  };

  // Navigate to mechanic profile
  const handleMechanicPress = (mechanic) => {
    navigation.navigate('MechanicPublicProfile', { mechanic });
  };

  const renderMechanicCard = ({ item }) => {
    const initials = item.name
      ? item.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
      : 'M';

    return (
      <Pressable
        onPress={() => handleMechanicPress(item)}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.surface },
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.cardHeader}>
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            {item.avatarUrl && item.avatarUrl.trim() ? (
              <Image 
                source={{ uri: item.avatarUrl }} 
                style={styles.avatar}
                onError={(e) => {
                  // If image fails to load, it will fall back to placeholder
                  console.warn('Failed to load mechanic avatar:', item.avatarUrl);
                }}
              />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: item.isOnline ? '#DCFCE7' : '#F3F4F6' }]}>
                <Text style={[styles.avatarText, { color: item.isOnline ? '#16A34A' : '#6B7280' }]}>
                  {initials}
                </Text>
              </View>
            )}
            {/* Online indicator dot */}
            <View style={[
              styles.statusDot,
              { backgroundColor: item.isOnline ? '#22C55E' : '#9CA3AF' }
            ]} />
          </View>

          {/* Info */}
          <View style={styles.cardInfo}>
            <View style={styles.rowBetween}>
              <Text style={[styles.name, { color: colors.textPrimary }]}>
                {item.name}
              </Text>
              {item.isOnline && (
                <View style={styles.onlineBadge}>
                  <Text style={styles.onlineBadgeText}>ONLINE</Text>
                </View>
              )}
            </View>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {item.rating != null && item.rating > 0 ? `${item.rating.toFixed(1)} ★ • ` : ''}
              {item.totalJobs != null && item.totalJobs > 0 ? `${item.totalJobs} jobs` : 'New mechanic'}
            </Text>
            {item.skills && item.skills.length > 0 && (
              <Text style={[styles.skills, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.skills.join(' • ')}
              </Text>
            )}
          </View>
        </View>

        {/* Action button - only show for online mechanics */}
        {item.isOnline && (
          <TouchableOpacity
            style={[
              styles.button, 
              { backgroundColor: '#DC2626' },
              (isCreating && requestingMechanicId === item.id) && styles.buttonDisabled
            ]}
            onPress={(e) => {
              e.stopPropagation?.();
              handleRequest(item);
            }}
            disabled={isCreating && requestingMechanicId === item.id}
          >
            <Text style={styles.buttonText}>
              {(isCreating && requestingMechanicId === item.id) ? 'Sending...' : 'Request Now'}
            </Text>
          </TouchableOpacity>
        )}
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        Nearby Mechanics
      </Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        {onlineMechanics.length} online • {offlineMechanics.length} offline
      </Text>

      <View
        style={[
          styles.mapContainer,
          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        ]}
      >
        {region ? (
          <MapView style={styles.map} initialRegion={region}>
            {/* Current user location - Green marker */}
            <Marker
              coordinate={{
                latitude: region.latitude,
                longitude: region.longitude,
              }}
              title="You are here"
              pinColor="#22C55E"
            />
            
            {/* Online mechanics - Blue markers */}
            {onlineMechanics.map((m) => (
              m.latitude && m.longitude && (
                <Marker
                  key={`online-${m.id}`}
                  coordinate={{
                    latitude: m.latitude,
                    longitude: m.longitude,
                  }}
                  title={m.name}
                  description={`${m.rating?.toFixed(1) || '0'} ★ • Online`}
                  pinColor="#3B82F6"
                  onCalloutPress={() => handleMechanicPress(m)}
                />
              )
            ))}

            {/* Offline mechanics - Gray markers (only those with coordinates) */}
            {offlineMechanics.map((m) => (
              m.latitude && m.longitude && (
                <Marker
                  key={`offline-${m.id}`}
                  coordinate={{
                    latitude: m.latitude,
                    longitude: m.longitude,
                  }}
                  title={m.name}
                  description="Offline"
                  pinColor="#9CA3AF"
                  onCalloutPress={() => handleMechanicPress(m)}
                />
              )
            ))}
          </MapView>
        ) : (
          <View style={styles.mapFallback}>
            <Text style={[styles.mapFallbackText, { color: colors.textMuted }]}>
              {locError || 'Locating you…'}
            </Text>
          </View>
        )}
      </View>

      {/* Map Legend */}
      <View style={styles.legendContainer}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#22C55E' }]} />
          <Text style={[styles.legendText, { color: colors.textMuted }]}>You</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
          <Text style={[styles.legendText, { color: colors.textMuted }]}>Online</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#9CA3AF' }]} />
          <Text style={[styles.legendText, { color: colors.textMuted }]}>Offline</Text>
        </View>
      </View>

      <TextInput
        style={[
          styles.search,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="Search by name or skill (e.g. tire, battery)"
        placeholderTextColor="#6b7280"
        value={query}
        onChangeText={setQuery}
      />

      <FlatList
        contentContainerStyle={styles.list}
        data={onlineMechanics}
        keyExtractor={(item) => `online-${item.id}`}
        extraData={mechanics} // Re-render when mechanics data changes
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Online mechanics ({onlineMechanics.length})
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {loading ? 'Loading mechanics...' : 'No mechanics online'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              {loading 
                ? 'Please wait while we fetch available mechanics.'
                : 'Pull down to refresh or check back later.'}
            </Text>
          </View>
        }
        renderItem={renderMechanicCard}
        ListFooterComponent={
          recentMechanics.length > 0 ? (
            <View style={styles.recentSection}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Recently online (last 5 min)
              </Text>
              {recentMechanics.map((item) => (
                <View key={`recent-${item.id}`}>
                  {renderMechanicCard({ item })}
                </View>
              ))}
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 12,
  },
  mapContainer: {
    height: 200,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 8,
  },
  map: {
    flex: 1,
  },
  mapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapFallbackText: {
    color: '#9ca3af',
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  subtitle: {
    color: '#9ca3af',
    paddingHorizontal: 16,
    marginBottom: 12,
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 8,
  },
  search: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
    color: 'white',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#0f172a',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#0f172a',
  },
  cardInfo: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    flex: 1,
  },
  onlineBadge: {
    backgroundColor: '#22C55E',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  onlineBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
  distance: {
    color: '#facc15',
    fontWeight: '500',
  },
  meta: {
    color: '#9ca3af',
    marginTop: 2,
    fontSize: 13,
  },
  skills: {
    color: '#e5e7eb',
    marginTop: 4,
    fontSize: 12,
  },
  button: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#dc2626',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  buttonDisabled: {
    backgroundColor: '#4b5563',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  recentSection: {
    marginTop: 16,
  },
});

