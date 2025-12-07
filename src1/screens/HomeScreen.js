import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { getTopRatedShops } from '../utils/supabaseRest';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const navigation = useNavigation();
  const { mode, colors, toggleTheme } = useTheme();
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0;

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchShops = useCallback(async () => {
    try {
      const data = await getTopRatedShops(5);
      // Map database fields from shops table
      const mappedShops = data.map((row) => ({
        id: row.id,
        shopName: row.name || 'Unnamed Shop',
        shopImage: row.shop_image_url || row.image_url || null,
        shopDescription: row.description || '',
        email: row.email || '',
        phone: row.phone || '',
        address: row.address || '',
        rating: parseFloat(row.average_rating) || 0,
        totalReviews: row.ratings_count || 0,
        status: row.status || '',
        operatingHours: row.operating_hours || row.hours || '',
        // services is an ARRAY in the database
        specialty: Array.isArray(row.services) 
          ? row.services 
          : (row.services ? String(row.services).split(',').map((s) => s.trim()).filter(Boolean) : []),
        isOnline: row.status === 'open' || row.status === 'active',
        latitude: row.latitude,
        longitude: row.longitude,
        ownerName: row.owner_name || '',
      }));
      setShops(mappedShops);
    } catch (error) {
      console.warn('Failed to fetch shops:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchShops();
    }, [fetchShops])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchShops();
  };

  const handleShopPress = (shop) => {
    navigation.navigate('ShopDetail', { shop });
  };

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'S';
    return name
      .trim()
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <Ionicons key={i} name="star" size={14} color="#fbbf24" />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <Ionicons key={i} name="star-half" size={14} color="#fbbf24" />
        );
      } else {
        stars.push(
          <Ionicons key={i} name="star-outline" size={14} color="#6b7280" />
        );
      }
    }
    return stars;
  };

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: topPad },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <View style={[styles.hero, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.themeToggle, { borderColor: colors.border }]}
          onPress={toggleTheme}
        >
          <Ionicons
            name={mode === 'dark' ? 'sunny' : 'moon'}
            size={18}
            color={colors.textPrimary}
          />
        </TouchableOpacity>

        <View style={styles.heroHeader}>
          <View>
            <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
              Need a mechanic now?
            </Text>
            <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
              Find trusted shops and emergency help near you.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.emergencyButton, { backgroundColor: colors.danger }]}
          onPress={() => navigation.navigate('Mechanics')}
        >
          <Ionicons name="warning" size={18} color="white" style={{ marginRight: 8 }} />
          <Text style={styles.emergencyText}>Emergency mechanic</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Top Rated Shops
          </Text>
          <Ionicons name="storefront-outline" size={20} color={colors.textSecondary} />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading shops...
            </Text>
          </View>
        ) : shops.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="storefront-outline" size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No shops available
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Check back later for new shops in your area.
            </Text>
          </View>
        ) : (
          shops.map((shop) => (
            <TouchableOpacity
              key={shop.id}
              style={[styles.shopCard, { backgroundColor: colors.surface }]}
              onPress={() => handleShopPress(shop)}
              activeOpacity={0.8}
            >
              {/* Shop Front Image */}
              <View style={styles.shopImageContainer}>
                {shop.shopImage ? (
                  <Image 
                    source={{ uri: shop.shopImage }} 
                    style={styles.shopImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.shopImagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                    <Ionicons name="storefront" size={48} color={colors.textMuted} />
                  </View>
                )}
                {/* Rating Badge */}
                <View style={styles.ratingBadge}>
                  <Ionicons name="star" size={14} color="#fbbf24" />
                  <Text style={styles.ratingBadgeText}>{shop.rating.toFixed(1)}</Text>
                </View>
                {/* Status Badge */}
                {shop.isOnline && (
                  <View style={styles.statusBadge}>
                    <View style={styles.statusDotSmall} />
                    <Text style={styles.statusBadgeText}>Open</Text>
                  </View>
                )}
              </View>

              {/* Shop Info */}
              <View style={styles.shopCardContent}>
                <Text style={[styles.shopName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {shop.shopName}
                </Text>
                
                <View style={styles.ratingContainer}>
                  <View style={styles.starsRow}>
                    {renderStars(shop.rating)}
                  </View>
                  <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                    ({shop.totalReviews} reviews)
                  </Text>
                </View>

                {shop.specialty.length > 0 && (
                  <View style={styles.specialtyContainer}>
                    {shop.specialty.slice(0, 3).map((spec, index) => (
                      <View
                        key={index}
                        style={[styles.specialtyChip, { backgroundColor: colors.surfaceAlt }]}
                      >
                        <Text style={[styles.specialtyText, { color: colors.textSecondary }]}>
                          {spec}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.shopCardFooter}>
                  <View style={styles.statItem}>
                    <Ionicons name="construct-outline" size={14} color={colors.textMuted} />
                    <Text style={[styles.statText, { color: colors.textSecondary }]}>
                      {shop.specialty?.length || 0} services
                    </Text>
                  </View>
                  <View style={styles.viewButton}>
                    <Text style={[styles.viewButtonText, { color: colors.primary }]}>View Shop</Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  hero: {
    padding: 24,
    paddingTop: 48,
    backgroundColor: '#0f172a',
    position: 'relative',
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  heroSubtitle: {
    color: '#e5e7eb',
    marginBottom: 16,
    fontSize: 15,
  },
  emergencyButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  themeToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    top: 16,
  },
  emergencyText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: '700',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyCard: {
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  shopCard: {
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  shopImageContainer: {
    position: 'relative',
    width: '100%',
    height: 160,
  },
  shopImage: {
    width: '100%',
    height: '100%',
  },
  shopImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  ratingBadgeText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'white',
  },
  statusBadgeText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  shopCardContent: {
    padding: 16,
  },
  shopName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: 'row',
    marginRight: 6,
  },
  ratingText: {
    fontSize: 13,
  },
  specialtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  specialtyChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  specialtyText: {
    fontSize: 12,
    fontWeight: '500',
  },
  shopCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 13,
    fontWeight: '500',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
