import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
  Modal,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { createOrder } from '../utils/supabaseRest';

export default function CartScreen() {
  const navigation = useNavigation();
  const { items, total, clearCart, removeFromCart, updateQuantity } = useCart();
  const { user } = useAuth();
  const { colors } = useTheme();
  const topPad =
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 0;

  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);

  const handleOpenCheckout = () => {
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to your cart before checkout.');
      return;
    }
    setCheckoutModalVisible(true);
  };

  const handleConfirmCheckout = async () => {
    if (!user?.email) {
      Alert.alert('Login Required', 'Please login to complete your order.');
      return;
    }

    setProcessing(true);
    try {
      // Prepare order items with product details
      const orderItems = items.map(item => ({
        product_id: item.id,
        product_name: item.name,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity,
        brand: item.brand || null,
        category: item.category || null,
        shop_id: item.shopId || null,
        shop_name: item.shopName || null,
      }));

      // Create order in Supabase
      const orderData = {
        customer_email: user.email,
        customer_name: user.fullName || user.email,
        total_amount: total,
        items: orderItems,
      };

      const result = await createOrder(orderData);
      
      if (result && result[0]) {
        setOrderId(result[0].id);
      }
      
      // Clear cart after successful order
      await clearCart();
      
      setOrderSuccess(true);
    } catch (error) {
      console.error('Checkout failed:', error);
      Alert.alert('Checkout Failed', 'Unable to process your order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCloseSuccessModal = () => {
    setOrderSuccess(false);
    setOrderId(null);
    setCheckoutModalVisible(false);
    navigation.navigate('Dashboard');
  };

  const getTotalQuantity = () => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: topPad },
      ]}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Shopping Cart
        </Text>
        <View style={styles.headerRight}>
          {items.length > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={styles.badgeText}>{getTotalQuantity()}</Text>
            </View>
          )}
        </View>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cart-outline" size={64} color={colors.textMuted} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Your cart is empty
          </Text>
          <TouchableOpacity
            style={[styles.shopButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('Marketplace')}
          >
            <Text style={styles.shopButtonText}>Browse Products</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            contentContainerStyle={styles.list}
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={[styles.item, { backgroundColor: colors.surface }]}>
                <View style={styles.itemRow}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.itemImage} />
                  ) : (
                    <View style={[styles.imagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                      <Ionicons name="cube-outline" size={24} color={colors.textMuted} />
                    </View>
                  )}
                  <View style={styles.itemInfo}>
                    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
                      {item.name}
                    </Text>
                    {item.brand && (
                      <Text style={[styles.brand, { color: colors.textMuted }]}>
                        {item.brand}
                      </Text>
                    )}
                    <Text style={[styles.price, { color: colors.primary }]}>
                      ₱{item.price.toLocaleString()}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.itemActions}>
                  <View style={styles.quantityControls}>
                    <TouchableOpacity
                      style={[styles.qtyButton, { backgroundColor: colors.surfaceAlt }]}
                      onPress={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Ionicons name="remove" size={18} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={[styles.qtyText, { color: colors.textPrimary }]}>
                      {item.quantity}
                    </Text>
                    <TouchableOpacity
                      style={[styles.qtyButton, { backgroundColor: colors.surfaceAlt }]}
                      onPress={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Ionicons name="add" size={18} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                  
                  <Text style={[styles.subtotal, { color: colors.textSecondary }]}>
                    ₱{(item.price * item.quantity).toLocaleString()}
                  </Text>
                  
                  <TouchableOpacity 
                    style={styles.removeButton}
                    onPress={() => removeFromCart(item.id)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
          
          <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                Total ({getTotalQuantity()} items)
              </Text>
              <Text style={[styles.total, { color: colors.textPrimary }]}>
                ₱{total.toLocaleString()}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.checkoutButton, { backgroundColor: colors.primary }]}
              onPress={handleOpenCheckout}
            >
              <Ionicons name="card-outline" size={20} color="white" />
              <Text style={styles.checkoutButtonText}>Proceed to Checkout</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Checkout Confirmation Modal */}
      <Modal
        visible={checkoutModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => !processing && setCheckoutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            {orderSuccess ? (
              // Success State
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Ionicons name="checkmark-circle" size={64} color="#22c55e" />
                </View>
                <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
                  Order Placed Successfully!
                </Text>
                <Text style={[styles.successMessage, { color: colors.textSecondary }]}>
                  Thank you for your order. Your order has been received and is being processed.
                </Text>
                {orderId && (
                  <Text style={[styles.orderIdText, { color: colors.textMuted }]}>
                    Order ID: {orderId.slice(0, 8)}...
                  </Text>
                )}
                <TouchableOpacity
                  style={[styles.doneButton, { backgroundColor: colors.primary }]}
                  onPress={handleCloseSuccessModal}
                >
                  <Text style={styles.doneButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Checkout Confirmation
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                    Confirm Checkout
                  </Text>
                  {!processing && (
                    <TouchableOpacity
                      style={styles.modalCloseButton}
                      onPress={() => setCheckoutModalVisible(false)}
                    >
                      <Ionicons name="close" size={24} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Customer Info */}
                <View style={[styles.customerInfo, { backgroundColor: colors.background }]}>
                  <Ionicons name="person-outline" size={20} color={colors.primary} />
                  <View style={styles.customerDetails}>
                    <Text style={[styles.customerName, { color: colors.textPrimary }]}>
                      {user?.fullName || 'Customer'}
                    </Text>
                    <Text style={[styles.customerEmail, { color: colors.textMuted }]}>
                      {user?.email || 'No email'}
                    </Text>
                  </View>
                </View>

                {/* Order Summary */}
                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                  Order Summary
                </Text>
                <ScrollView style={styles.itemsList} showsVerticalScrollIndicator={false}>
                  {items.map((item, index) => (
                    <View 
                      key={item.id} 
                      style={[
                        styles.summaryItem, 
                        { borderBottomColor: colors.border },
                        index === items.length - 1 && { borderBottomWidth: 0 }
                      ]}
                    >
                      <View style={styles.summaryItemLeft}>
                        {item.image ? (
                          <Image source={{ uri: item.image }} style={styles.summaryItemImage} />
                        ) : (
                          <View style={[styles.summaryImagePlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                            <Ionicons name="cube-outline" size={16} color={colors.textMuted} />
                          </View>
                        )}
                        <View style={styles.summaryItemInfo}>
                          <Text style={[styles.summaryItemName, { color: colors.textPrimary }]} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <Text style={[styles.summaryItemQty, { color: colors.textMuted }]}>
                            Qty: {item.quantity} × ₱{item.price.toLocaleString()}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.summaryItemPrice, { color: colors.textPrimary }]}>
                        ₱{(item.price * item.quantity).toLocaleString()}
                      </Text>
                    </View>
                  ))}
                </ScrollView>

                {/* Total */}
                <View style={[styles.totalSection, { borderTopColor: colors.border }]}>
                  <View style={styles.totalLine}>
                    <Text style={[styles.totalLineLabel, { color: colors.textSecondary }]}>
                      Items ({getTotalQuantity()})
                    </Text>
                    <Text style={[styles.totalLineValue, { color: colors.textPrimary }]}>
                      ₱{total.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.totalLine}>
                    <Text style={[styles.grandTotalLabel, { color: colors.textPrimary }]}>
                      Total Amount
                    </Text>
                    <Text style={[styles.grandTotalValue, { color: colors.primary }]}>
                      ₱{total.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.confirmButton, { backgroundColor: colors.primary }]}
                    onPress={handleConfirmCheckout}
                    disabled={processing}
                  >
                    {processing ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                        <Text style={styles.confirmButtonText}>Confirm Order</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  
                  {!processing && (
                    <TouchableOpacity
                      style={[styles.cancelButton, { borderColor: colors.border }]}
                      onPress={() => setCheckoutModalVisible(false)}
                    >
                      <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  shopButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  shopButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  list: {
    padding: 16,
    paddingBottom: 8,
  },
  item: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  imagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontWeight: '600',
    fontSize: 15,
    marginBottom: 4,
  },
  brand: {
    fontSize: 12,
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 16,
    fontWeight: '600',
    minWidth: 24,
    textAlign: 'center',
  },
  subtotal: {
    fontSize: 14,
    fontWeight: '600',
  },
  removeButton: {
    padding: 8,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 14,
  },
  total: {
    fontSize: 24,
    fontWeight: '700',
  },
  checkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  checkoutButtonText: {
    color: 'white',
    fontSize: 16,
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
    maxHeight: '85%',
    borderRadius: 20,
    padding: 20,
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
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalCloseButton: {
    padding: 4,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  customerEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  itemsList: {
    maxHeight: 200,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  summaryItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  summaryItemImage: {
    width: 40,
    height: 40,
    borderRadius: 6,
  },
  summaryImagePlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryItemInfo: {
    marginLeft: 10,
    flex: 1,
  },
  summaryItemName: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryItemQty: {
    fontSize: 12,
    marginTop: 2,
  },
  summaryItemPrice: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLineLabel: {
    fontSize: 14,
  },
  totalLineValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalActions: {
    marginTop: 20,
    gap: 12,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  // Success State
  successContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  successIcon: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  orderIdText: {
    fontSize: 12,
    marginBottom: 24,
  },
  doneButton: {
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 12,
  },
  doneButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
