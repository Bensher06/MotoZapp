import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';

import { useMechanic } from '../context/mechanicContext';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import {
  calculateDistanceKm,
  Coordinates,
} from '../utils/distanceCalculator';

export const NavigationScreen: React.FC = () => {
  // On web, react-native-maps is not supported in this Expo setup.
  // Show a helpful message instead of trying to render the native map.
  if (Platform.OS === 'web') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Navigation</Text>
        <Card>
          <Text style={styles.label}>Map preview not available on web</Text>
          <Text style={[styles.helper, { marginTop: 8 }]}>
            To see live GPS navigation and the route to the customer, open this
            mechanic app on an Android or iOS device using Expo Go or a native
            build.
          </Text>
        </Card>
      </View>
    );
  }

  const router = useRouter();
  const { currentJob } = useMechanic();

  const [mechanicLocation, setMechanicLocation] = useState<Coordinates | null>(
    null,
  );
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    const requestLocation = async () => {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setPermissionDenied(true);
          return;
        }

        const loc = await Location.getCurrentPositionAsync({});
        setMechanicLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      } catch {
        setPermissionDenied(true);
      }
    };

    void requestLocation();
  }, []);

  if (!currentJob) {
    return (
      <View style={styles.centered}>
        <Text>No active job to navigate to.</Text>
        <Button
          label="Back to Requests"
          onPress={() => router.replace('/(mechanic)/requests')}
          variant="outline"
          style={{ marginTop: 12 }}
        />
      </View>
    );
  }

  const customer = currentJob.customerLocation;
  const center: Coordinates = mechanicLocation ?? customer;

  const initialRegion: Region = {
    latitude: center.latitude,
    longitude: center.longitude,
    latitudeDelta: 0.03,
    longitudeDelta: 0.03,
  };

  let etaMinutes: number | null = null;
  if (mechanicLocation) {
    const distanceKm = calculateDistanceKm(mechanicLocation, customer);
    const avgSpeedKmh = 30; // assume 30km/h city driving
    etaMinutes = Math.round((distanceKm / avgSpeedKmh) * 60);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Navigation</Text>
      <Card>
        <Text style={styles.label}>Destination</Text>
        <Text style={styles.value}>{currentJob.customerName}</Text>
        <Text style={styles.value}>{currentJob.serviceType}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>Location</Text>
        <Text style={styles.value}>
          {customer.latitude.toFixed(5)}, {customer.longitude.toFixed(5)}
        </Text>

        {etaMinutes !== null && (
          <Text style={[styles.helper, { marginTop: 8 }]}>
            Approx. ETA: {etaMinutes} min (est.)
          </Text>
        )}

        {permissionDenied && (
          <Text style={[styles.helper, { marginTop: 8, color: '#DC2626' }]}>
            Location permission denied. Enable GPS to see your live position.
          </Text>
        )}
      </Card>

      <View style={styles.mapWrapper}>
        <MapView style={styles.map} initialRegion={initialRegion}>
          <Marker
            coordinate={customer}
            title="Customer"
            description={currentJob.serviceType}
          />
          {mechanicLocation && (
            <>
              <Marker
                coordinate={mechanicLocation}
                title="You (Mechanic)"
                pinColor="#8B1E3F"
              />
              <Polyline
                coordinates={[mechanicLocation, customer]}
                strokeColor="#8B1E3F"
                strokeWidth={3}
              />
            </>
          )}
        </MapView>

        <Pressable
          style={styles.mapTouchOverlay}
          onPress={() => router.push('/(mechanic)/navigation-full')}>
          <View style={styles.fullscreenHint}>
            <Ionicons name="expand-outline" size={16} color="#FFFFFF" />
            <Text style={styles.fullscreenHintText}>Tap map for fullscreen</Text>
          </View>
        </Pressable>
      </View>

      <Button
        label="Back to Job Tracking"
        onPress={() => router.replace('/(mechanic)/job-tracking')}
        variant="outline"
        style={{ marginTop: 8 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  value: {
    marginTop: 2,
    fontSize: 14,
    color: '#111827',
  },
  helper: {
    fontSize: 12,
    color: '#6B7280',
  },
  mapWrapper: {
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
    height: 260,
  },
  map: {
    flex: 1,
  },
  mapTouchOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  fullscreenHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopLeftRadius: 12,
  },
  fullscreenHintText: {
    marginLeft: 4,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});

