import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useMechanic } from '../mechanic_app/(mechanic)/context/mechanicContext';

export default function MechanicHomeScreen() {
  const { mechanic, requests, earnings } = useMechanic();

  if (!mechanic) {
    return (
      <View style={styles.centered}>
        <Text>Loading mechanic profile…</Text>
      </View>
    );
  }

  const pending = requests.pending.length;
  const accepted = requests.accepted.length;
  const completed = requests.completed.length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <Text style={styles.badge}>Mechanic portal</Text>
      <Text style={styles.title}>Hi, {mechanic.name}</Text>
      <Text style={styles.subtitle}>
        You are logged in as a mechanic. Use the dedicated mechanic app UI to
        manage jobs, earnings, and navigation.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Overview</Text>
        <Text style={styles.line}>Rating: {mechanic.rating.toFixed(1)} ★</Text>
        <Text style={styles.line}>Total jobs: {mechanic.totalJobs}</Text>
        <Text style={styles.line}>Pending requests: {pending}</Text>
        <Text style={styles.line}>Accepted today: {accepted}</Text>
        <Text style={styles.line}>Completed: {completed}</Text>
        {earnings && (
          <Text style={styles.line}>Total earnings: ₱{earnings.total}</Text>
        )}
      </View>

      <Text style={styles.helper}>
        Note: The full mechanic UI (requests, navigation, earnings) is
        implemented under `src/mechanic_app`. You can hook its screens directly
        into this navigator later if you want a richer mechanic experience
        inside the same app shell.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
    flexGrow: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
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
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#111827',
  },
  line: {
    fontSize: 13,
    color: '#4B5563',
    marginTop: 2,
  },
  helper: {
    marginTop: 16,
    fontSize: 12,
    color: '#6B7280',
  },
});


