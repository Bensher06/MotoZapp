import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMechanic } from '../context/mechanicContext';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

export const EarningsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { earnings, fetchEarnings } = useMechanic();

  useEffect(() => {
    void fetchEarnings();
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!earnings) {
    return (
      <View style={styles.centered}>
        <Text>Loading earnings...</Text>
      </View>
    );
  }

  const hasDaily = earnings.daily.length > 0;
  const hasWeekly = earnings.weekly.length > 0;
  const maxDaily = hasDaily ? Math.max(...earnings.daily) : 1;
  const maxWeekly = hasWeekly ? Math.max(...earnings.weekly) : 1;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.title}>Earnings Dashboard</Text>
      </View>
      <Card>
        <Text style={styles.label}>Total Earnings</Text>
        <Text style={styles.total}>₱ {earnings.total.toLocaleString()}</Text>
        <Text style={[styles.helper, { marginTop: 4 }]}>
          {earnings.jobsCompleted} jobs completed • Average rating{' '}
          {earnings.averageRating.toFixed(1)} ★
        </Text>
      </Card>

      <Card>
        <Text style={styles.label}>Daily (last 7 days)</Text>
        {hasDaily ? (
          <View style={styles.seriesRow}>
            {earnings.daily.map((v, index) => (
              <View key={index} style={styles.seriesItem}>
                <View
                  style={[
                    styles.bar,
                    { height: 10 + (v / maxDaily) * 60 },
                  ]}
                />
                <Text style={styles.seriesLabel}>D{index + 1}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.helper}>No earnings data yet.</Text>
        )}
      </Card>

      <Card>
        <Text style={styles.label}>Weekly (last 4 weeks)</Text>
        {hasWeekly ? (
          <View style={styles.seriesRow}>
            {earnings.weekly.map((v, index) => (
              <View key={index} style={styles.seriesItem}>
                <View
                  style={[
                    styles.bar,
                    { height: 10 + (v / maxWeekly) * 60 },
                  ]}
                />
                <Text style={styles.seriesLabel}>W{index + 1}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.helper}>No weekly earnings yet.</Text>
        )}
      </Card>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    marginRight: 8,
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
  total: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  helper: {
    fontSize: 12,
    color: '#6B7280',
  },
  seriesRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 12,
  },
  seriesItem: {
    alignItems: 'center',
    marginRight: 8,
  },
  bar: {
    width: 14,
    borderRadius: 999,
    backgroundColor: '#8B1E3F',
  },
  seriesLabel: {
    marginTop: 4,
    fontSize: 10,
    color: '#6B7280',
  },
});


