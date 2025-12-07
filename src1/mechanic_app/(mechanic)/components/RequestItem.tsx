import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { formatDate } from '../utils/formatDate';

const PRIMARY_COLOR = '#8B1E3F';

export interface RequestItemData {
  id: string;
  customerName: string;
  serviceType: string;
  distanceKm: number;
  createdAt: string;
  notes?: string;
  status: 'pending' | 'accepted' | 'completed';
}

interface RequestItemProps {
  request: RequestItemData;
}

export const RequestItem: React.FC<RequestItemProps> = ({ request }) => {
  return (
    <Card>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{request.customerName}</Text>
          <Text style={styles.service}>{request.serviceType}</Text>
        </View>
        <View style={styles.badge}>
          <Ionicons name="location" size={14} color="#FFFFFF" />
          <Text style={styles.badgeText}>{request.distanceKm.toFixed(1)} km</Text>
        </View>
      </View>
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={14} color="#6B7280" />
          <Text style={styles.metaText}>{formatDate(request.createdAt)}</Text>
        </View>
        <View style={styles.statusWrapper}>
          <View
            style={[
              styles.statusPill,
              request.status === 'pending' && styles.statusPending,
              request.status === 'accepted' && styles.statusAccepted,
              request.status === 'completed' && styles.statusCompleted,
            ]}>
            <Text style={styles.statusText}>{request.status.toUpperCase()}</Text>
          </View>
        </View>
      </View>
      {request.notes && <Text style={styles.notes}>{request.notes}</Text>}
    </Card>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  service: {
    marginTop: 2,
    fontSize: 13,
    color: '#6B7280',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  badgeText: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  } as const,
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  statusPill: {
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusPending: {
    backgroundColor: '#F97316',
  },
  statusAccepted: {
    backgroundColor: '#0EA5E9',
  },
  statusCompleted: {
    backgroundColor: '#10B981',
  },
  notes: {
    marginTop: 8,
    fontSize: 13,
    color: '#4B5563',
  },
});



