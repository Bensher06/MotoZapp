import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
  Linking,
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useCart } from '../contexts/CartContext';
import { getShopById } from '../utils/supabaseRest';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const { addToCart } = useCart();
  const product = route.params?.product;

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  useEffect(() => {
    if (product?.shop_id) {
      fetchShop();
    }
  }, [product?.shop_id]);

  const fetchShop = async () => {
    try {
      setLoading(true);
      const shopData = await getShopById(product.shop_id);
      if (shopData) {
        // Map shop data to match expected structure
        setShop({
          id: shopData.id,
          shopName: shopData.name || shopData.shop_name || 'Unknown Shop',
          name: shopData.name || shopData.shop_name || 'Unknown Shop',
          shopDescription: shopData.description || shopData.shop_description || '',
          email: shopData.email || '',
          phone: shopData.phone || '',
          address: shopData.address || '',
          rating: parseFloat(shopData.average_rating) || parseFloat(shopData.rating) || 0,
          average_rating: parseFloat(shopData.average_rating) || parseFloat(shopData.rating) || 0,
          totalReviews: shopData.ratings_count || shopData.total_reviews || 0,
          ratings_count: shopData.ratings_count || shopData.total_reviews || 0,
          specialty: shopData.services || shopData.specialty || [],
          isOnline: shopData.status === 'open' || shopData.is_online === true,
          shopImage: shopData.shop_image_url || shopData.image_url || null,
        });
      }
    } catch (error) {
      console.warn('Failed to fetch shop:', error);
    } finally {
      setLoading(false);
    }
  };

  const openQuantityModal = () => {
    setSelectedQuantity(1);
    setModalVisible(true);
  };

  const handleConfirmAddToCart = () => {
    if (product && selectedQuantity > 0) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image_url,
        shopId: product.shop_id,
        shopName: shop?.name || product.shop_name || 'Unknown Shop',
        brand: product.brand,
        category: product.category,
      }, selectedQuantity);
      
      setModalVisible(false);
      // Navigate to Dashboard to show cart summary
      navigation.navigate('Dashboard');
    }
  };

  const incrementQuantity = () => {
    const maxQty = product?.quantity || 99;
    if (selectedQuantity < maxQty) {
      setSelectedQuantity(prev => prev + 1);
    }
  };

  const decrementQuantity = () => {
    if (selectedQuantity > 1) {
      setSelectedQuantity(prev => prev - 1);
    }
  };

  const handleCallShop = () => {
    if (shop?.phone) {
      Linking.openURL(`tel:${shop.phone}`);
    }
  };

  const handleViewShop = () => {
    if (shop) {
      navigation.navigate('ShopDetail', { shop });
    }
  };

  const renderStars = (rating, size = 18) => {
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

  if (!product) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textPrimary }}>No product data provided.</Text>
      </View>
    );
  }

  const isOutOfStock = product.quantity === 0;
  const isUnavailable = product.status !== 'active';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          Product Details
        </Text>
        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => navigation.navigate('Dashboard')}
        >
          <Ionicons name="cart-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Product Image */}
        <View style={styles.imageContainer}>
          {product.image_url ? (
            <Image
              source={{ uri: product.image_url }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.imagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="cube-outline" size={64} color={colors.textMuted} />
            </View>
          )}
          {isOutOfStock && (
            <View style={styles.outOfStockBadge}>
              <Text style={styles.outOfStockText}>Out of Stock</Text>
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.productName, { color: colors.textPrimary }]}>
            {product.name}
          </Text>

          {product.brand && (
            <Text style={[styles.brand, { color: colors.textMuted }]}>
              Brand: {product.brand}
            </Text>
          )}

          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: colors.primary }]}>
              ₱{product.price.toLocaleString()}
            </Text>
            {product.ratings > 0 && (
              <View style={styles.ratingContainer}>
                <View style={styles.starsRow}>
                  {renderStars(product.ratings)}
                </View>
                <Text style={[styles.ratingText, { color: colors.textMuted }]}>
                  {product.ratings.toFixed(1)} ({product.ratings_count || 0} reviews)
                </Text>
              </View>
            )}
          </View>

          {/* Stock Status */}
          <View style={styles.stockRow}>
            <Ionicons
              name={product.quantity > 0 ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={product.quantity > 0 ? '#22c55e' : '#ef4444'}
            />
            <Text
              style={[
                styles.stockText,
                {
                  color: product.quantity > 0 ? '#22c55e' : '#ef4444',
                },
              ]}
            >
              {product.quantity > 0
                ? `${product.quantity} available in stock`
                : 'Currently out of stock'}
            </Text>
          </View>

          {/* Category */}
          {product.category && (
            <View style={styles.categoryRow}>
              <Ionicons name="pricetag-outline" size={18} color={colors.textMuted} />
              <Text style={[styles.categoryText, { color: colors.textMuted }]}>
                Category: {product.category}
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        {product.description && (
          <View style={[styles.descriptionCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Description
            </Text>
            <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>
              {product.description}
            </Text>
          </View>
        )}

        {/* Shop Info */}
        {shop && (
          <View style={[styles.shopCard, { backgroundColor: colors.surface }]}>
            <View style={styles.shopCardHeader}>
              <Ionicons name="storefront-outline" size={20} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Sold by
              </Text>
            </View>
            <TouchableOpacity onPress={handleViewShop} style={styles.shopInfo}>
              <Text style={[styles.shopName, { color: colors.textPrimary }]}>
                {shop.name || shop.shop_name || 'Unknown Shop'}
              </Text>
              {(shop.average_rating > 0 || shop.rating > 0) && (
                <View style={styles.shopRating}>
                  <Ionicons name="star" size={14} color="#fbbf24" />
                  <Text style={[styles.shopRatingText, { color: colors.textMuted }]}>
                    {(shop.average_rating || shop.rating || 0).toFixed(1)} ({shop.ratings_count || shop.total_reviews || 0} reviews)
                  </Text>
                </View>
              )}
              {shop.phone && (
                <TouchableOpacity
                  style={styles.contactButton}
                  onPress={handleCallShop}
                >
                  <Ionicons name="call-outline" size={16} color={colors.primary} />
                  <Text style={[styles.contactButtonText, { color: colors.primary }]}>
                    {shop.phone}
                  </Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewShopButton, { borderColor: colors.border }]}
              onPress={handleViewShop}
            >
              <Text style={[styles.viewShopText, { color: colors.primary }]}>
                View Shop Details
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Add to Cart Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.addToCartButton,
              { backgroundColor: colors.primary },
              (isOutOfStock || isUnavailable) && styles.buttonDisabled,
            ]}
            onPress={openQuantityModal}
            disabled={isOutOfStock || isUnavailable}
          >
            <Ionicons name="cart" size={20} color="white" />
            <Text style={styles.addToCartText}>
              {isOutOfStock
                ? 'Out of Stock'
                : isUnavailable
                ? 'Unavailable'
                : 'Add to Cart'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewCartButton, { borderColor: colors.border }]}
            onPress={() => navigation.navigate('Dashboard')}
          >
            <Ionicons name="list-outline" size={18} color={colors.textPrimary} />
            <Text style={[styles.viewCartText, { color: colors.textPrimary }]}>
              View Cart Summary
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Quantity Selection Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Select Quantity
              </Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Product Preview */}
            <View style={styles.modalProductPreview}>
              {product.image_url ? (
                <Image
                  source={{ uri: product.image_url }}
                  style={styles.modalProductImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.modalImagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name="cube-outline" size={32} color={colors.textMuted} />
                </View>
              )}
              <View style={styles.modalProductInfo}>
                <Text style={[styles.modalProductName, { color: colors.textPrimary }]} numberOfLines={2}>
                  {product.name}
                </Text>
                <Text style={[styles.modalProductPrice, { color: colors.primary }]}>
                  ₱{product.price.toLocaleString()}
                </Text>
                <Text style={[styles.modalStockText, { color: colors.textMuted }]}>
                  {product.quantity} available
                </Text>
              </View>
            </View>

            {/* Quantity Selector */}
            <View style={styles.quantitySelector}>
              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  { backgroundColor: colors.surfaceAlt },
                  selectedQuantity <= 1 && styles.quantityButtonDisabled,
                ]}
                onPress={decrementQuantity}
                disabled={selectedQuantity <= 1}
              >
                <Ionicons
                  name="remove"
                  size={24}
                  color={selectedQuantity <= 1 ? colors.textMuted : colors.textPrimary}
                />
              </TouchableOpacity>

              <View style={[styles.quantityDisplay, { backgroundColor: colors.background }]}>
                <Text style={[styles.quantityText, { color: colors.textPrimary }]}>
                  {selectedQuantity}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  { backgroundColor: colors.surfaceAlt },
                  selectedQuantity >= product.quantity && styles.quantityButtonDisabled,
                ]}
                onPress={incrementQuantity}
                disabled={selectedQuantity >= product.quantity}
              >
                <Ionicons
                  name="add"
                  size={24}
                  color={selectedQuantity >= product.quantity ? colors.textMuted : colors.textPrimary}
                />
              </TouchableOpacity>
            </View>

            {/* Total Price */}
            <View style={styles.modalTotalRow}>
              <Text style={[styles.modalTotalLabel, { color: colors.textSecondary }]}>
                Total:
              </Text>
              <Text style={[styles.modalTotalPrice, { color: colors.primary }]}>
                ₱{(product.price * selectedQuantity).toLocaleString()}
              </Text>
            </View>

            {/* Confirm Button */}
            <TouchableOpacity
              style={[styles.modalConfirmButton, { backgroundColor: colors.primary }]}
              onPress={handleConfirmAddToCart}
            >
              <Ionicons name="cart" size={20} color="white" />
              <Text style={styles.modalConfirmText}>
                Add {selectedQuantity} to Cart
              </Text>
            </TouchableOpacity>

            {/* Cancel Button */}
            <TouchableOpacity
              style={[styles.modalCancelButton, { borderColor: colors.border }]}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  cartButton: {
    padding: 8,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 300,
    backgroundColor: '#0f172a',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outOfStockBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  outOfStockText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  infoCard: {
    padding: 20,
    marginTop: -20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  productName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  brand: {
    fontSize: 14,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  price: {
    fontSize: 28,
    fontWeight: '700',
  },
  ratingContainer: {
    alignItems: 'flex-end',
  },
  starsRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 12,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  stockText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryText: {
    fontSize: 14,
  },
  descriptionCard: {
    padding: 20,
    marginTop: 12,
    borderRadius: 16,
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 22,
  },
  shopCard: {
    padding: 20,
    marginTop: 12,
    borderRadius: 16,
    marginHorizontal: 16,
  },
  shopCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  shopInfo: {
    marginBottom: 16,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  shopRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  shopRatingText: {
    fontSize: 13,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  viewShopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  viewShopText: {
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 12,
  },
  addToCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  addToCartText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  viewCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  viewCartText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalProductPreview: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 16,
  },
  modalProductImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  modalImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalProductInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  modalProductName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  modalProductPrice: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalStockText: {
    fontSize: 13,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 16,
  },
  quantityButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonDisabled: {
    opacity: 0.5,
  },
  quantityDisplay: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 24,
    fontWeight: '700',
  },
  modalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTotalLabel: {
    fontSize: 16,
  },
  modalTotalPrice: {
    fontSize: 24,
    fontWeight: '700',
  },
  modalConfirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 12,
  },
  modalConfirmText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalCancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
