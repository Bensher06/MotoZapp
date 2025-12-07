import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  AppStateStatus,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useMechanic } from '../context/mechanicContext';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { updateMechanicAvailability } from '../../../utils/supabaseRest';

const PRIMARY_COLOR = '#8B1E3F';
const LOCATION_UPDATE_INTERVAL = 60000; // 1 minute in milliseconds

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { mechanic, updateProfile, logout } = useMechanic();
  const [isUpdating, setIsUpdating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [lastLocationUpdate, setLastLocationUpdate] = useState<Date | null>(null);
  
  // Refs for background tracking
  const locationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // Request location permissions
  const requestLocationPermissions = async (): Promise<boolean> => {
    try {
      // Request foreground permission first
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        setLocationError('Location permission denied. Cannot go online.');
        return false;
      }

      // Try to request background permission (needed for continuous tracking)
      // This may not be available on all platforms/configurations
      try {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        if (backgroundStatus === 'granted') {
          console.log('Background location permission granted');
        } else {
          console.log('Background location permission not granted, using foreground only');
        }
      } catch (bgError) {
        // Background permissions might not be available, continue with foreground only
        console.log('Background permission not available:', bgError);
      }

      return true;
    } catch (error) {
      console.error('Permission request failed:', error);
      setLocationError('Failed to request location permissions');
      return false;
    }
  };

  // Get current location and update database
  const updateLocationInBackground = async () => {
    if (!mechanic?.email || !mechanic?.availability) return;

    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      await updateMechanicAvailability(
        mechanic.email,
        true,
        location.coords.latitude,
        location.coords.longitude
      );

      setLastLocationUpdate(new Date());
      console.log(
        `[Background] Location updated: (${location.coords.latitude}, ${location.coords.longitude})`
      );
    } catch (error) {
      console.warn('Background location update failed:', error);
    }
  };

  // Start background location tracking
  const startLocationTracking = () => {
    // Clear any existing interval
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
    }

    // Start new interval - update every 1 minute
    locationIntervalRef.current = setInterval(() => {
      updateLocationInBackground();
    }, LOCATION_UPDATE_INTERVAL);

    console.log('Location tracking started (every 1 minute)');
  };

  // Stop background location tracking
  const stopLocationTracking = () => {
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
      locationIntervalRef.current = null;
    }
    setLastLocationUpdate(null);
    console.log('Location tracking stopped');
  };

  // Handle app state changes (foreground/background)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App came to foreground - refresh location if online
        if (mechanic?.availability) {
          updateLocationInBackground();
        }
      }
      appStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [mechanic?.availability, mechanic?.email]);

  // Start/stop tracking based on availability
  useEffect(() => {
    if (mechanic?.availability) {
      startLocationTracking();
    } else {
      stopLocationTracking();
    }

    // Cleanup on unmount
    return () => {
      stopLocationTracking();
    };
  }, [mechanic?.availability]);

  if (!mechanic) {
    return (
      <View style={styles.centered}>
        <Text>Loading profile...</Text>
      </View>
    );
  }

  const onToggleAvailability = async () => {
    const newAvailability = !mechanic.availability;
    setIsUpdating(true);
    setLocationError(null);

    try {
      let latitude: number | null = null;
      let longitude: number | null = null;

      // If going online, request permissions and get current GPS location
      if (newAvailability) {
        const hasPermission = await requestLocationPermissions();
        if (!hasPermission) {
          setIsUpdating(false);
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        latitude = location.coords.latitude;
        longitude = location.coords.longitude;
      }

      // Update in Supabase
      await updateMechanicAvailability(
        mechanic.email,
        newAvailability,
        latitude,
        longitude
      );

      // Update local state
      updateProfile({ 
        availability: newAvailability,
      });

      if (newAvailability) {
        setLastLocationUpdate(new Date());
        console.log(`Mechanic is now ONLINE at (${latitude}, ${longitude})`);
      } else {
        console.log('Mechanic is now OFFLINE');
      }
    } catch (error: any) {
      console.error('Failed to update availability:', error);
      setLocationError(error?.message || 'Failed to update status');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.avatar}
          onPress={() => navigation.navigate('MechanicEditProfile')}
        >
          {mechanic.avatarUrl ? (
            <Image
              source={{ uri: mechanic.avatarUrl }}
              style={styles.avatarImage}
            />
          ) : (
            <Ionicons name="construct-outline" size={32} color={PRIMARY_COLOR} />
          )}
        </TouchableOpacity>
        <View style={styles.infoColumn}>
          <Text style={styles.name}>{mechanic.name}</Text>
          <Text style={styles.sub}>{mechanic.email}</Text>
          <Text style={styles.sub}>{mechanic.phone}</Text>
          <View style={styles.ratingRow}>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={16} color="#FACC15" />
              <Text style={styles.ratingText}>{mechanic.rating.toFixed(1)}</Text>
            </View>
            <Text style={styles.ratingLabel}>Mechanic rating</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => {
            logout();
            navigation.replace('MechanicLogin');
          }}>
          <Ionicons name="log-out-outline" size={20} color="#111827" />
        </TouchableOpacity>
      </View>

      <Card>
        <View style={styles.rowSpace}>
          <View style={{ flex: 1 }}>
            <View style={styles.onlineHeader}>
              <Text style={styles.label}>Go Online</Text>
              {mechanic.availability && (
                <View style={styles.onlineBadge}>
                  <View style={styles.onlineDot} />
                  <Text style={styles.onlineText}>LIVE</Text>
                </View>
              )}
            </View>
            <Text style={styles.helper}>
              {mechanic.availability 
                ? 'You are visible to customers. Location updates every minute.'
                : 'Toggle to start receiving on-call job requests.'}
            </Text>
            {mechanic.availability && lastLocationUpdate && (
              <Text style={styles.lastUpdateText}>
                📍 Last update: {lastLocationUpdate.toLocaleTimeString()}
              </Text>
            )}
            {locationError && (
              <Text style={styles.errorText}>{locationError}</Text>
            )}
          </View>
          {isUpdating ? (
            <ActivityIndicator size="small" color={PRIMARY_COLOR} />
          ) : (
            <Switch
              value={mechanic.availability}
              onValueChange={onToggleAvailability}
              thumbColor={mechanic.availability ? '#22C55E' : '#E5E7EB'}
              trackColor={{ false: '#D1D5DB', true: '#BBF7D0' }}
            />
          )}
        </View>
      </Card>

      <Card>
        <Text style={styles.label}>Skills</Text>
        <View style={styles.chipRow}>
          {mechanic.skills.map((skill) => (
            <View key={skill} style={styles.chip}>
              <Text style={styles.chipText}>{skill}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.helper, { marginTop: 8 }]}>
          {mechanic.certifications}
        </Text>
      </Card>

      <Card>
        <Text style={styles.label}>Quick Actions</Text>
        <Button
          label="View Service Requests"
          onPress={() => navigation.navigate('MechanicRequests')}
          iconName="list-outline"
          style={{ marginTop: 8 }}
        />
        <Button
          label="Earnings Dashboard"
          onPress={() => navigation.navigate('MechanicEarnings')}
          iconName="wallet-outline"
          variant="secondary"
          style={{ marginTop: 8 }}
        />
        <Button
          label="Ratings & Reviews"
          onPress={() => navigation.navigate('MechanicReviews')}
          iconName="star-outline"
          variant="secondary"
          style={{ marginTop: 8 }}
        />
      </Card>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 48,
    paddingBottom: 32,
    backgroundColor: '#FFFFFF',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoColumn: {
    flex: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    marginRight: 12,
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 999,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  sub: {
    fontSize: 13,
    color: '#6B7280',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ratingText: {
    marginLeft: 4,
    fontSize: 13,
    color: '#FACC15',
    fontWeight: '600',
  },
  ratingLabel: {
    marginLeft: 8,
    fontSize: 12,
    color: '#6B7280',
  },
  logoutButton: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
  },
  rowSpace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  helper: {
    marginTop: 2,
    fontSize: 12,
    color: '#6B7280',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  chipText: {
    fontSize: 12,
    color: '#111827',
  },
  onlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
    marginRight: 4,
  },
  onlineText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16A34A',
  },
  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: '#DC2626',
  },
  lastUpdateText: {
    marginTop: 4,
    fontSize: 11,
    color: '#16A34A',
  },
});


