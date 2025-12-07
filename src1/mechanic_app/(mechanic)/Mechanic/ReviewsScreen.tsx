import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMechanic } from '../context/mechanicContext';
import { ReviewItem } from '../components/ReviewItem';

export const ReviewsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { reviews, fetchReviews } = useMechanic();

  useEffect(() => {
    void fetchReviews();
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        <Text style={styles.title}>Ratings &amp; Reviews</Text>
      </View>

      {reviews.length === 0 ? (
        <Text style={styles.helper}>No reviews yet.</Text>
      ) : (
        reviews.map((review) => (
          <ReviewItem
            key={review.id}
            review={{
              id: review.id,
              customerName: review.customerName,
              rating: review.rating,
              comment: review.comment,
              createdAt: review.createdAt,
            }}
          />
        ))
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  helper: {
    marginTop: 8,
    fontSize: 13,
    color: '#6B7280',
  },
});


