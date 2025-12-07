import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import * as Location from 'expo-location';

import { useMechanic } from '../context/mechanicContext';
import {
  calculateDistanceKm,
  Coordinates,
} from '../utils/distanceCalculator';
import { Button } from '../components/Button';

export const NavigationFullScreen: React.FC = () => {
  const router = useRouter();
  const { currentJob } = useMechanic();

  // Web fallback: no native map
  if (Platform.OS === 'web') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Navigation</Text>
        <Text style={styles.helper}>
          Fullscreen GPS map is only available on Android and iOS devices.
        </Text>
        <Button
          label="Back"
          onPress={() => router.back()}
          variant="outline"
          style={{ marginTop: 12 }}
        />
      </View>
    );
  }

  const [mechanicLocation, setMechanicLocation] = useState<Coordinates | null>(
    null,
  );

  useEffect(() => {
    const requestLocation = async () => {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          return;
        }
        const loc = await Location.getCurrentPositionAsync({});
        setMechanicLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      } catch {
        // ignore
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
    const avgSpeedKmh = 30;
    etaMinutes = Math.round((distanceKm / avgSpeedKmh) * 60);
  }

  return (
    <View style={styles.fullContainer}>
      <MapView style={StyleSheet.absoluteFillObject} initialRegion={initialRegion}>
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

      <View style={styles.overlayTop}>
        <Text style={styles.overlayTitle}>{currentJob.customerName}</Text>
        {etaMinutes !== null && (
          <Text style={styles.overlaySubtitle}>
            ETA ~ {etaMinutes} min • {currentJob.serviceType}
          </Text>
        )}
      </View>

      <View style={styles.overlayBottom}>
        <Button
          label="Close Fullscreen"
          onPress={() => router.back()}
          variant="outline"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  helper: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  overlayTop: {
    position: 'absolute',
    top: 40,
    left: 16,
    right: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
  },
  overlayTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  overlaySubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: '#D1D5DB',
  },
  overlayBottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 32,
  },
});


