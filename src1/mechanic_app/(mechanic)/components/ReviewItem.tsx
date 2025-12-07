import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { formatDate } from '../utils/formatDate';

export interface ReviewItemData {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ReviewItemProps {
  review: ReviewItemData;
}

export const ReviewItem: React.FC<ReviewItemProps> = ({ review }) => {
  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.name}>{review.customerName}</Text>
        <View style={styles.stars}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Ionicons
              key={index}
              name={index < review.rating ? 'star' : 'star-outline'}
              size={16}
              color="#FACC15"
            />
          ))}
        </View>
      </View>
      <Text style={styles.comment}>{review.comment}</Text>
      <Text style={styles.date}>{formatDate(review.createdAt)}</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  stars: {
    flexDirection: 'row',
    gap: 2,
  } as const,
  comment: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});



