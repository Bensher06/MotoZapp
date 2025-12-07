import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMechanic } from '../context/mechanicContext';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

const steps = [
  'accepted',
  'on_the_way',
  'arrived',
  'repairing',
  'completed',
] as const;

export const JobTrackingScreen: React.FC = () => {
  const router = useRouter();
  const { currentJob, updateJobStatus, endJob } = useMechanic();

  if (!currentJob) {
    return (
      <View style={styles.centered}>
        <Text>No active job.</Text>
        <Button
          label="Back to Requests"
          onPress={() => router.replace('/(mechanic)/requests')}
          variant="outline"
          style={{ marginTop: 12 }}
        />
      </View>
    );
  }

  const currentIndex = steps.indexOf(currentJob.status);

  const advance = async () => {
    const nextIndex = currentIndex + 1;
    if (nextIndex >= steps.length) {
      await endJob();
      router.replace('/(mechanic)/requests');
      return;
    }
    const nextStatus = steps[nextIndex];
    if (nextStatus === 'completed') {
      await endJob();
      router.replace('/(mechanic)/earnings');
    } else {
      updateJobStatus(nextStatus);
    }
  };

  const labelForStatus = (status: (typeof steps)[number]) => {
    switch (status) {
      case 'accepted':
        return 'Request Accepted';
      case 'on_the_way':
        return 'On the Way';
      case 'arrived':
        return 'Arrived';
      case 'repairing':
        return 'Repairing';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <Text style={styles.title}>Current Job</Text>
      <Card>
        <Text style={styles.label}>Customer</Text>
        <Text style={styles.value}>{currentJob.customerName}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>Service</Text>
        <Text style={styles.value}>{currentJob.serviceType}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>Location</Text>
        <Text style={styles.value}>
          {currentJob.customerLocation.latitude.toFixed(4)},{' '}
          {currentJob.customerLocation.longitude.toFixed(4)}
        </Text>
      </Card>

      <Card>
        <Text style={styles.label}>Job Timeline</Text>
        {steps.map((status, index) => {
          const isActive = index === currentIndex;
          const isDone = index < currentIndex;

          return (
            <View key={status} style={styles.stepRow}>
              <View
                style={[
                  styles.stepDot,
                  isActive && styles.stepDotActive,
                  isDone && styles.stepDotDone,
                ]}
              />
              <Text
                style={[
                  styles.stepText,
                  isActive && styles.stepTextActive,
                  isDone && styles.stepTextDone,
                ]}>
                {labelForStatus(status)}
              </Text>
            </View>
          );
        })}
      </Card>

      <Button
        label={
          currentJob.status === 'completed'
            ? 'Finish Job'
            : 'Next Step'
        }
        onPress={advance}
        iconName="arrow-forward-circle-outline"
        style={{ marginTop: 8 }}
      />
      <Button
        label="Open Navigation"
        onPress={() => router.push('/(mechanic)/navigation')}
        iconName="navigate-outline"
        variant="secondary"
        style={{ marginTop: 8 }}
      />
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
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    marginRight: 8,
    backgroundColor: '#D1D5DB',
  },
  stepDotActive: {
    backgroundColor: '#8B1E3F',
  },
  stepDotDone: {
    backgroundColor: '#10B981',
  },
  stepText: {
    fontSize: 13,
    color: '#6B7280',
  },
  stepTextActive: {
    color: '#111827',
    fontWeight: '600',
  },
  stepTextDone: {
    color: '#16A34A',
  },
});


