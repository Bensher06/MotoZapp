import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { updateMechanicProfile } from '../utils/supabaseRest';

export default function MechanicPublicProfileScreen() {
  const route = useRoute();
  const mechanic = route.params?.mechanic;
  const customerLocation = route.params?.customerLocation || null;

  const [userLocation, setUserLocation] = useState(null);
  const [region, setRegion] = useState(null);
  const [locError, setLocError] = useState(null);
  const [rating, setRating] = useState(
    typeof mechanic?.rating === 'number' ? mechanic.rating : 0,
  );

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocError('Location permission was denied.');
          return;
        }
        const current = await Location.getCurrentPositionAsync({});
        const currentCoords = {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        };
        setUserLocation(currentCoords);

        const base = customerLocation || currentCoords;
        setRegion({
          latitude: base.latitude,
          longitude: base.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      } catch (e) {
        console.warn('Failed to get location', e);
        setLocError('Unable to fetch current location.');
      }
    })();
  }, [customerLocation]);

  if (!mechanic) {
    return (
      <View style={styles.centered}>
        <Text>No mechanic data provided.</Text>
      </View>
    );
  }

  const initials =
    typeof mechanic.name === 'string' && mechanic.name.trim().length > 0
      ? mechanic.name
          .trim()
          .split(' ')
          .map((p: string) => p[0])
          .join('')
          .toUpperCase()
      : 'M';

  const handleRate = (value: number) => {
    setRating(value);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.badge}>Mechanic profile</Text>

      <View style={styles.headerRow}>
        <View style={styles.avatarWrapper}>
          {mechanic.avatarUrl ? (
            <Image source={{ uri: mechanic.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name}>{mechanic.name}</Text>
          {mechanic.email && (
            <Text style={styles.meta}>{mechanic.email}</Text>
          )}
          {mechanic.phone && (
            <Text style={styles.meta}>{mechanic.phone}</Text>
          )}
          <Text style={styles.meta}>
            {mechanic.jobsDone != null ? `${mechanic.jobsDone} jobs • ` : ''}
            {rating.toFixed(1)} ★
          </Text>
        </View>
      </View>

      <View style={styles.mapContainer}>
        {region ? (
          <MapView style={styles.map} initialRegion={region}>
            {customerLocation && (
              <Marker
                coordinate={customerLocation}
                title="Your mechanic is here"
                pinColor="#22c55e"
              />
            )}
            {userLocation && !customerLocation && (
              <Marker
                coordinate={userLocation}
                title="You"
                pinColor="#22c55e"
              />
            )}
            {mechanic.latitude && mechanic.longitude && (
              <Marker
                coordinate={{
                  latitude: mechanic.latitude,
                  longitude: mechanic.longitude,
                }}
                title={mechanic.name}
                description="Mechanic location"
              />
            )}
            {customerLocation && mechanic.latitude && mechanic.longitude && (
              <Polyline
                coordinates={[
                  customerLocation,
                  { latitude: mechanic.latitude, longitude: mechanic.longitude },
                ]}
                strokeColor="#8B1E3F"
                strokeWidth={3}
              />
            )}
          </MapView>
        ) : (
          <View style={styles.mapFallback}>
            <Text style={styles.mapFallbackText}>
              {locError || 'Location not available.'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>About this mechanic</Text>
        {mechanic.skills && mechanic.skills.length > 0 && (
          <Text style={styles.text}>
            Specialty: {mechanic.skills.join(' • ')}
          </Text>
        )}
        {mechanic.experience && (
          <Text style={styles.text}>Experience: {mechanic.experience}</Text>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Rate this mechanic</Text>
        <View style={styles.ratingRow}>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <TouchableOpacity
                key={value}
                onPress={() => handleRate(value)}
                style={styles.starButton}>
                <Ionicons
                  name={value <= rating ? 'star' : 'star-outline'}
                  size={24}
                  color={value <= rating ? '#facc15' : '#9ca3af'}
                />
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={[
              styles.submitButton,
              !mechanic.email && styles.submitButtonDisabled,
            ]}
            disabled={!mechanic.email}
            onPress={async () => {
              if (!mechanic.email) return;
              try {
                await updateMechanicProfile(mechanic.email, { rating });
              } catch (e) {
                console.warn('Failed to save mechanic rating', e);
              }
            }}>
            <Text
              style={[
                styles.submitButtonText,
                !mechanic.email && styles.submitButtonTextDisabled,
              ]}>
              Submit
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.ratingText}>
          Your rating: {rating.toFixed(1)} / 5
        </Text>
      </View>
    </ScrollView>
  );
}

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
    padding: 20,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#111827',
    color: '#E5E7EB',
    fontSize: 12,
    marginBottom: 8,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  meta: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  mapContainer: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: '#E5E7EB',
  },
  map: {
    flex: 1,
  },
  mapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  mapFallbackText: {
    fontSize: 13,
    color: '#6B7280',
  },
  sectionTitle: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  text: {
    marginTop: 4,
    fontSize: 13,
    color: '#4B5563',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  avatarWrapper: {
    marginRight: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  headerText: {
    flex: 1,
  },
  sectionCard: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starButton: {
    marginRight: 4,
  },
  ratingText: {
    marginTop: 6,
    fontSize: 13,
    color: '#4B5563',
  },
  submitButton: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#111827',
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  submitButtonTextDisabled: {
    color: '#E5E7EB',
  },
});

