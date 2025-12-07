import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMechanic } from '../context/mechanicContext';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { formatDate } from '../utils/formatDate';

export const RequestDetailsScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { requests, acceptRequest, declineRequest, startJob } = useMechanic();

  const all = [
    ...requests.pending,
    ...requests.accepted,
    ...requests.completed,
  ];
  const request = all.find((r) => r.id === id);

  if (!id || !request) {
    return (
      <View style={styles.centered}>
        <Text>Request not found.</Text>
        <Button
          label="Back to Requests"
          onPress={() => router.replace('/(mechanic)/requests')}
          variant="outline"
          style={{ marginTop: 12 }}
        />
      </View>
    );
  }

  const handleAccept = async () => {
    await acceptRequest(request.id);
    router.replace('/(mechanic)/requests');
  };

  const handleDecline = async () => {
    await declineRequest(request.id);
    router.replace('/(mechanic)/requests');
  };

  const handleStartJob = async () => {
    await startJob(request.id);
    router.replace('/(mechanic)/job-tracking');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <Text style={styles.title}>Request Details</Text>
      <Card>
        <Text style={styles.label}>Customer</Text>
        <Text style={styles.value}>{request.customerName}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>Service</Text>
        <Text style={styles.value}>{request.serviceType}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>Location</Text>
        <Text style={styles.value}>
          {request.customerLocation.latitude.toFixed(4)},{' '}
          {request.customerLocation.longitude.toFixed(4)} •{' '}
          {request.distanceKm.toFixed(1)} km away
        </Text>

        <Text style={[styles.label, { marginTop: 12 }]}>Requested At</Text>
        <Text style={styles.value}>{formatDate(request.createdAt)}</Text>

        {request.notes ? (
          <>
            <Text style={[styles.label, { marginTop: 12 }]}>Notes</Text>
            <Text style={styles.value}>{request.notes}</Text>
          </>
        ) : null}
      </Card>

      <Button
        label="Start Job"
        onPress={handleStartJob}
        iconName="play-outline"
        style={{ marginTop: 8 }}
      />
      {request.status === 'pending' && (
        <>
          <Button
            label="Accept Request"
            onPress={handleAccept}
            iconName="checkmark-circle-outline"
            variant="secondary"
            style={{ marginTop: 8 }}
          />
          <Button
            label="Decline"
            onPress={handleDecline}
            iconName="close-circle-outline"
            variant="outline"
            style={{ marginTop: 8 }}
          />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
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
});


