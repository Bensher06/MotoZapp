import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Linking,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useCart } from '../contexts/CartContext';
import { getShopProducts, getShopReviews } from '../utils/supabaseRest';

const { width } = Dimensions.get('window');
const PRODUCT_CARD_WIDTH = (width - 48) / 2;

export default function ShopDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const { addToCart } = useCart();
  const shop = route.params?.shop;

  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchData = useCallback(async () => {
    if (!shop?.id) return;
    
    try {
      const [productsData, reviewsData] = await Promise.all([
        getShopProducts(shop.id).catch(() => []),
        getShopReviews(shop.id).catch(() => []),
      ]);
      setProducts(productsData || []);
      setReviews(reviewsData || []);
    } catch (error) {
      console.warn('Failed to fetch shop data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [shop?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleAddToCart = (product) => {
    addToCart({
      id: product.id,
      name: product.name || product.product_name,
      price: product.price,
      image: product.image_url || product.image,
      shopId: shop.id,
      shopName: shop.shopName,
    });
  };

  const handleCall = () => {
    if (shop.phone) {
      Linking.openURL(`tel:${shop.phone}`);
    }
  };

  const handleEmail = () => {
    if (shop.email) {
      Linking.openURL(`mailto:${shop.email}`);
    }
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

  const renderStars = (rating, size = 16) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Ionicons key={i} name="star" size={size} color="#fbbf24" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<Ionicons key={i} name="star-half" size={size} color="#fbbf24" />);
      } else {
        stars.push(<Ionicons key={i} name="star-outline" size={size} color="#6b7280" />);
      }
    }
    return stars;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (!shop) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textPrimary }}>No shop data provided.</Text>
      </View>
    );
  }

  const renderOverviewTab = () => (
    <View style={styles.overviewContainer}>
      {/* About Section */}
      <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
        <View style={styles.overviewCardHeader}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.overviewCardTitle, { color: colors.textPrimary }]}>About</Text>
        </View>
        <Text style={[styles.overviewDescription, { color: colors.textSecondary }]}>
          {shop.shopDescription || 'No description available for this shop.'}
        </Text>
      </View>

      {/* Contact Section */}
      <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
        <View style={styles.overviewCardHeader}>
          <Ionicons name="call-outline" size={20} color={colors.primary} />
          <Text style={[styles.overviewCardTitle, { color: colors.textPrimary }]}>Contact</Text>
        </View>
        
        {shop.phone && (
          <TouchableOpacity style={styles.contactRow} onPress={handleCall}>
            <View style={[styles.contactIconBg, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="call" size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={[styles.contactLabel, { color: colors.textMuted }]}>Phone</Text>
              <Text style={[styles.contactValue, { color: colors.textPrimary }]}>{shop.phone}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        {shop.email && (
          <TouchableOpacity style={styles.contactRow} onPress={handleEmail}>
            <View style={[styles.contactIconBg, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="mail" size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={[styles.contactLabel, { color: colors.textMuted }]}>Email</Text>
              <Text style={[styles.contactValue, { color: colors.textPrimary }]}>{shop.email}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        {shop.address && (
          <View style={styles.contactRow}>
            <View style={[styles.contactIconBg, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="location" size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={[styles.contactLabel, { color: colors.textMuted }]}>Address</Text>
              <Text style={[styles.contactValue, { color: colors.textPrimary }]}>{shop.address}</Text>
            </View>
          </View>
        )}

        {shop.operatingHours && (
          <View style={styles.contactRow}>
            <View style={[styles.contactIconBg, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="time" size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={[styles.contactLabel, { color: colors.textMuted }]}>Operating Hours</Text>
              <Text style={[styles.contactValue, { color: colors.textPrimary }]}>{shop.operatingHours}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Services/Specialties Section */}
      {shop.specialty && shop.specialty.length > 0 && (
        <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
          <View style={styles.overviewCardHeader}>
            <Ionicons name="construct-outline" size={20} color={colors.primary} />
            <Text style={[styles.overviewCardTitle, { color: colors.textPrimary }]}>Services</Text>
          </View>
          <View style={styles.servicesGrid}>
            {shop.specialty.map((spec, index) => (
              <View
                key={index}
                style={[styles.serviceItem, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
                <Text style={[styles.serviceText, { color: colors.textSecondary }]}>{spec}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Stats Section */}
      <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
        <View style={styles.overviewCardHeader}>
          <Ionicons name="stats-chart-outline" size={20} color={colors.primary} />
          <Text style={[styles.overviewCardTitle, { color: colors.textPrimary }]}>Statistics</Text>
        </View>
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>{shop.rating.toFixed(1)}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Rating</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>{shop.totalReviews}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Reviews</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>{products.length}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Products</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>{shop.specialty?.length || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Services</Text>
          </View>
        </View>
      </View>

      {/* Book Service Button */}
      <TouchableOpacity
        style={[styles.bookButton, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('Bookings', { preselectedShop: shop })}
      >
        <Ionicons name="calendar-outline" size={20} color="white" />
        <Text style={styles.bookButtonText}>Book a Service</Text>
      </TouchableOpacity>
    </View>
  );

  const renderProductsTab = () => (
    <View style={styles.productsContainer}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading products...</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
          <Ionicons name="cube-outline" size={56} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No products available</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            This shop hasn't added any products yet.
          </Text>
        </View>
      ) : (
        <View style={styles.productsGrid}>
          {products.map((product) => (
            <View
              key={product.id}
              style={[styles.productCard, { backgroundColor: colors.surface }]}
            >
              {product.image_url ? (
                <Image
                  source={{ uri: product.image_url }}
                  style={styles.productImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.productImagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name="cube-outline" size={36} color={colors.textMuted} />
                </View>
              )}
              <View style={styles.productInfo}>
                <Text
                  style={[styles.productName, { color: colors.textPrimary }]}
                  numberOfLines={2}
                >
                  {product.name}
                </Text>
                {product.category && (
                  <Text style={[styles.productCategory, { color: colors.textMuted }]}>
                    {product.category}
                  </Text>
                )}
                <View style={styles.productFooter}>
                  <Text style={[styles.productPrice, { color: colors.primary }]}>
                    ₱{product.price?.toLocaleString() || '0'}
                  </Text>
                  <TouchableOpacity
                    style={[styles.addButton, { backgroundColor: colors.primary }]}
                    onPress={() => handleAddToCart(product)}
                  >
                    <Ionicons name="add" size={18} color="white" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderReviewsTab = () => (
    <View style={styles.reviewsContainer}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading reviews...</Text>
        </View>
      ) : reviews.length === 0 ? (
        <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
          <Ionicons name="chatbubble-outline" size={56} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No reviews yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Be the first to review this shop!
          </Text>
        </View>
      ) : (
        <View style={styles.reviewsList}>
          {/* Rating Summary */}
          <View style={[styles.ratingSummary, { backgroundColor: colors.surface }]}>
            <View style={styles.ratingSummaryLeft}>
              <Text style={[styles.bigRating, { color: colors.textPrimary }]}>{shop.rating.toFixed(1)}</Text>
              <View style={styles.starsRowLarge}>
                {renderStars(shop.rating, 20)}
              </View>
              <Text style={[styles.reviewCount, { color: colors.textMuted }]}>
                {reviews.length} reviews
              </Text>
            </View>
          </View>

          {/* Reviews List */}
          {reviews.map((review) => (
            <View
              key={review.id}
              style={[styles.reviewCard, { backgroundColor: colors.surface }]}
            >
              <View style={styles.reviewHeader}>
                <View style={[styles.reviewerAvatar, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.reviewerInitials, { color: colors.textSecondary }]}>
                    {getInitials(review.customer_name)}
                  </Text>
                </View>
                <View style={styles.reviewerInfo}>
                  <Text style={[styles.reviewerName, { color: colors.textPrimary }]}>
                    {review.customer_name || 'Anonymous'}
                  </Text>
                  <Text style={[styles.reviewDate, { color: colors.textMuted }]}>
                    {formatDate(review.created_at)}
                  </Text>
                </View>
                <View style={styles.reviewRating}>
                  {renderStars(review.rating || 0, 14)}
                </View>
              </View>
              {review.comment && (
                <Text style={[styles.reviewComment, { color: colors.textSecondary }]}>
                  {review.comment}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with Shop Image */}
      <View style={styles.headerContainer}>
        {shop.shopImage ? (
          <Image source={{ uri: shop.shopImage }} style={styles.headerImage} resizeMode="cover" />
        ) : (
          <View style={[styles.headerImagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="storefront" size={64} color={colors.textMuted} />
          </View>
        )}
        <View style={styles.headerOverlay} />
        
        {/* Back Button */}
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>

        {/* Cart Button */}
        <TouchableOpacity
          style={[styles.cartButton, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
          onPress={() => navigation.navigate('Cart')}
        >
          <Ionicons name="cart-outline" size={24} color="white" />
        </TouchableOpacity>

        {/* Shop Name on Header */}
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerShopName} numberOfLines={2}>{shop.shopName}</Text>
          <View style={styles.headerRating}>
            <Ionicons name="star" size={16} color="#fbbf24" />
            <Text style={styles.headerRatingText}>{shop.rating.toFixed(1)}</Text>
            <Text style={styles.headerReviewCount}>({shop.totalReviews} reviews)</Text>
          </View>
          {shop.isOnline && (
            <View style={styles.headerStatusBadge}>
              <View style={styles.statusDotSmall} />
              <Text style={styles.headerStatusText}>Open Now</Text>
            </View>
          )}
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'overview' && [styles.activeTab, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('overview')}
        >
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={activeTab === 'overview' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'overview' ? colors.primary : colors.textMuted },
            ]}
          >
            Overview
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'products' && [styles.activeTab, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('products')}
        >
          <Ionicons
            name="cube-outline"
            size={18}
            color={activeTab === 'products' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'products' ? colors.primary : colors.textMuted },
            ]}
          >
            Products
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'reviews' && [styles.activeTab, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('reviews')}
        >
          <Ionicons
            name="chatbubble-outline"
            size={18}
            color={activeTab === 'reviews' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'reviews' ? colors.primary : colors.textMuted },
            ]}
          >
            Reviews
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'products' && renderProductsTab()}
        {activeTab === 'reviews' && renderReviewsTab()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContainer: {
    position: 'relative',
    width: '100%',
    height: 220,
  },
  headerImage: {
    width: '100%',
    height: '100%',
  },
  headerImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  backButton: {
    position: 'absolute',
    top: 48,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartButton: {
    position: 'absolute',
    top: 48,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  headerShopName: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  headerRatingText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  headerReviewCount: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
  },
  headerStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'white',
  },
  headerStatusText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  tabContainer: {
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 3,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  // Overview Tab Styles
  overviewContainer: {
    padding: 16,
    gap: 16,
  },
  overviewCard: {
    borderRadius: 16,
    padding: 16,
  },
  overviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  overviewCardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  overviewDescription: {
    fontSize: 14,
    lineHeight: 22,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  contactIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  servicesGrid: {
    gap: 10,
  },
  serviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 10,
  },
  serviceText: {
    fontSize: 14,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  bookButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Products Tab Styles
  productsContainer: {
    padding: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyState: {
    padding: 40,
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
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    width: PRODUCT_CARD_WIDTH,
    borderRadius: 12,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 130,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 18,
  },
  productCategory: {
    fontSize: 11,
    marginBottom: 8,
  },
  productFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Reviews Tab Styles
  reviewsContainer: {
    padding: 16,
  },
  ratingSummary: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  ratingSummaryLeft: {
    alignItems: 'center',
  },
  bigRating: {
    fontSize: 48,
    fontWeight: '700',
  },
  starsRowLarge: {
    flexDirection: 'row',
    marginVertical: 8,
  },
  reviewCount: {
    fontSize: 14,
  },
  reviewsList: {
    gap: 12,
  },
  reviewCard: {
    borderRadius: 12,
    padding: 16,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reviewerInitials: {
    fontSize: 16,
    fontWeight: '600',
  },
  reviewerInfo: {
    flex: 1,
  },
  reviewerName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  reviewDate: {
    fontSize: 12,
  },
  reviewRating: {
    flexDirection: 'row',
  },
  reviewComment: {
    fontSize: 14,
    lineHeight: 22,
  },
});
