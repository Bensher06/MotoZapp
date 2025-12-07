import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  Alert,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../contexts/ThemeContext';
import { getAllOrders, getShopProducts } from '../utils/supabaseRest';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function StoreOwnerDashboardScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const shop = route.params?.shop;

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchData = useCallback(async () => {
    try {
      const [ordersData, productsData] = await Promise.all([
        getAllOrders(),
        shop?.id ? getShopProducts(shop.id) : [],
      ]);

      // Filter orders that contain products from this shop
      const shopOrders = ordersData.filter(order => {
        if (!order.items) return false;
        const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
        return items.some(item => item.shop_id === shop?.id || item.shop_name === shop?.name);
      });

      setOrders(shopOrders);
      setProducts(productsData || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [shop?.id, shop?.name]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem('storeOwner');
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });
        },
      },
    ]);
  };

  // Calculate statistics
  const totalSales = orders.reduce((sum, order) => sum + (parseFloat(order.total_amount) || 0), 0);
  const totalOrders = orders.length;
  const totalQuantity = orders.reduce((sum, order) => {
    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items || [];
    return sum + items.reduce((itemSum, item) => itemSum + (item.quantity || 0), 0);
  }, 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;

  // Get sales data by date for analytics
  const getSalesAnalytics = () => {
    const last7Days = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at).toISOString().split('T')[0];
        return orderDate === dateStr;
      });
      
      const daySales = dayOrders.reduce((sum, order) => sum + (parseFloat(order.total_amount) || 0), 0);
      const dayQuantity = dayOrders.reduce((sum, order) => {
        const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items || [];
        return sum + items.reduce((itemSum, item) => itemSum + (item.quantity || 0), 0);
      }, 0);
      
      last7Days.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        sales: daySales,
        orders: dayOrders.length,
        quantity: dayQuantity,
      });
    }
    
    return last7Days;
  };

  const analytics = getSalesAnalytics();
  const maxSales = Math.max(...analytics.map(d => d.sales), 1);

  const renderOverview = () => (
    <View>
      {/* Stats Cards */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: '#22c55e20' }]}>
            <Ionicons name="cash-outline" size={24} color="#22c55e" />
          </View>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            ₱{totalSales.toLocaleString()}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Sales</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: '#3b82f620' }]}>
            <Ionicons name="receipt-outline" size={24} color="#3b82f6" />
          </View>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {totalOrders}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Orders</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: '#f59e0b20' }]}>
            <Ionicons name="cube-outline" size={24} color="#f59e0b" />
          </View>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {totalQuantity}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Items Sold</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: '#ef444420' }]}>
            <Ionicons name="time-outline" size={24} color="#ef4444" />
          </View>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {pendingOrders}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Pending</Text>
        </View>
      </View>

      {/* Sales Overview Chart */}
      <View style={[styles.chartCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Sales Overview (Last 7 Days)
        </Text>
        <View style={styles.chartContainer}>
          {analytics.map((day, index) => (
            <View key={index} style={styles.chartBar}>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${(day.sales / maxSales) * 100}%`,
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.barLabel, { color: colors.textMuted }]}>
                {day.date}
              </Text>
              <Text style={[styles.barValue, { color: colors.textSecondary }]}>
                ₱{day.sales > 1000 ? `${(day.sales/1000).toFixed(1)}k` : day.sales}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Quick Stats */}
      <View style={[styles.quickStats, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Quick Stats
        </Text>
        <View style={styles.quickStatsRow}>
          <View style={styles.quickStatItem}>
            <Text style={[styles.quickStatValue, { color: colors.primary }]}>
              {products.length}
            </Text>
            <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>
              Products
            </Text>
          </View>
          <View style={[styles.quickStatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.quickStatItem}>
            <Text style={[styles.quickStatValue, { color: '#22c55e' }]}>
              ₱{totalOrders > 0 ? (totalSales / totalOrders).toFixed(0) : 0}
            </Text>
            <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>
              Avg. Order
            </Text>
          </View>
          <View style={[styles.quickStatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.quickStatItem}>
            <Text style={[styles.quickStatValue, { color: '#f59e0b' }]}>
              {analytics.reduce((sum, d) => sum + d.orders, 0)}
            </Text>
            <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>
              This Week
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderPurchases = () => (
    <View>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 16 }]}>
        Customer Purchases
      </Text>
      {orders.length === 0 ? (
        <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
          <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No purchases yet
          </Text>
        </View>
      ) : (
        orders.map((order, index) => {
          const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items || [];
          const orderQuantity = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
          
          return (
            <View key={order.id || index} style={[styles.purchaseCard, { backgroundColor: colors.surface }]}>
              <View style={styles.purchaseHeader}>
                <View>
                  <Text style={[styles.customerName, { color: colors.textPrimary }]}>
                    {order.customer_name || 'Customer'}
                  </Text>
                  <Text style={[styles.orderDate, { color: colors.textMuted }]}>
                    {new Date(order.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { 
                  backgroundColor: order.status === 'pending' ? '#f59e0b20' : 
                    order.status === 'completed' ? '#22c55e20' : '#3b82f620'
                }]}>
                  <Text style={[styles.statusText, { 
                    color: order.status === 'pending' ? '#f59e0b' : 
                      order.status === 'completed' ? '#22c55e' : '#3b82f6'
                  }]}>
                    {order.status || 'pending'}
                  </Text>
                </View>
              </View>

              <View style={styles.purchaseItems}>
                {items.map((item, itemIndex) => (
                  <View key={itemIndex} style={styles.itemRow}>
                    <Text style={[styles.itemName, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.product_name}
                    </Text>
                    <Text style={[styles.itemQty, { color: colors.textMuted }]}>
                      x{item.quantity}
                    </Text>
                    <Text style={[styles.itemPrice, { color: colors.textPrimary }]}>
                      ₱{(item.subtotal || item.price * item.quantity).toLocaleString()}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={[styles.purchaseFooter, { borderTopColor: colors.border }]}>
                <View style={styles.footerRow}>
                  <Text style={[styles.totalLabel, { color: colors.textMuted }]}>
                    Total ({orderQuantity} items)
                  </Text>
                  <Text style={[styles.totalValue, { color: colors.primary }]}>
                    ₱{parseFloat(order.total_amount).toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          );
        })
      )}
    </View>
  );

  const renderOrders = () => (
    <View>
      <View style={styles.ordersHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Orders Summary
        </Text>
        <Text style={[styles.orderCount, { color: colors.primary }]}>
          {totalQuantity} items total
        </Text>
      </View>

      {/* Order Stats */}
      <View style={[styles.orderStatsCard, { backgroundColor: colors.surface }]}>
        <View style={styles.orderStatRow}>
          <View style={styles.orderStatItem}>
            <Ionicons name="checkmark-circle" size={24} color="#22c55e" />
            <Text style={[styles.orderStatValue, { color: colors.textPrimary }]}>
              {orders.filter(o => o.status === 'completed').length}
            </Text>
            <Text style={[styles.orderStatLabel, { color: colors.textMuted }]}>Completed</Text>
          </View>
          <View style={styles.orderStatItem}>
            <Ionicons name="time" size={24} color="#f59e0b" />
            <Text style={[styles.orderStatValue, { color: colors.textPrimary }]}>
              {orders.filter(o => o.status === 'pending').length}
            </Text>
            <Text style={[styles.orderStatLabel, { color: colors.textMuted }]}>Pending</Text>
          </View>
          <View style={styles.orderStatItem}>
            <Ionicons name="car" size={24} color="#3b82f6" />
            <Text style={[styles.orderStatValue, { color: colors.textPrimary }]}>
              {orders.filter(o => o.status === 'shipped' || o.status === 'processing').length}
            </Text>
            <Text style={[styles.orderStatLabel, { color: colors.textMuted }]}>Processing</Text>
          </View>
        </View>
      </View>

      {/* Items Breakdown */}
      <View style={[styles.itemsBreakdown, { backgroundColor: colors.surface }]}>
        <Text style={[styles.breakdownTitle, { color: colors.textPrimary }]}>
          Items Breakdown
        </Text>
        {(() => {
          // Aggregate items across all orders
          const itemsMap = {};
          orders.forEach(order => {
            const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items || [];
            items.forEach(item => {
              const key = item.product_name;
              if (itemsMap[key]) {
                itemsMap[key].quantity += item.quantity || 0;
                itemsMap[key].total += item.subtotal || (item.price * item.quantity) || 0;
              } else {
                itemsMap[key] = {
                  name: item.product_name,
                  quantity: item.quantity || 0,
                  total: item.subtotal || (item.price * item.quantity) || 0,
                };
              }
            });
          });
          
          const sortedItems = Object.values(itemsMap).sort((a, b) => b.quantity - a.quantity);
          
          return sortedItems.slice(0, 10).map((item, index) => (
            <View key={index} style={[styles.breakdownItem, { borderBottomColor: colors.border }]}>
              <View style={styles.breakdownLeft}>
                <Text style={[styles.breakdownRank, { color: colors.primary }]}>#{index + 1}</Text>
                <Text style={[styles.breakdownName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.name}
                </Text>
              </View>
              <View style={styles.breakdownRight}>
                <Text style={[styles.breakdownQty, { color: colors.textSecondary }]}>
                  {item.quantity} sold
                </Text>
                <Text style={[styles.breakdownTotal, { color: '#22c55e' }]}>
                  ₱{item.total.toLocaleString()}
                </Text>
              </View>
            </View>
          ));
        })()}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading dashboard...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <View>
          <Text style={[styles.shopName, { color: colors.textPrimary }]}>
            {shop?.name || shop?.shop_name || 'My Shop'}
          </Text>
          <Text style={[styles.welcomeText, { color: colors.textMuted }]}>
            Store Owner Dashboard
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && { backgroundColor: colors.primary + '20' }]}
          onPress={() => setActiveTab('overview')}
        >
          <Ionicons
            name="analytics-outline"
            size={20}
            color={activeTab === 'overview' ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.tabText, { color: activeTab === 'overview' ? colors.primary : colors.textMuted }]}>
            Overview
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'purchases' && { backgroundColor: colors.primary + '20' }]}
          onPress={() => setActiveTab('purchases')}
        >
          <Ionicons
            name="cart-outline"
            size={20}
            color={activeTab === 'purchases' ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.tabText, { color: activeTab === 'purchases' ? colors.primary : colors.textMuted }]}>
            Purchases
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'orders' && { backgroundColor: colors.primary + '20' }]}
          onPress={() => setActiveTab('orders')}
        >
          <Ionicons
            name="cube-outline"
            size={20}
            color={activeTab === 'orders' ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.tabText, { color: activeTab === 'orders' ? colors.primary : colors.textMuted }]}>
            Orders
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'purchases' && renderPurchases()}
        {activeTab === 'orders' && renderOrders()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  shopName: {
    fontSize: 22,
    fontWeight: '700',
  },
  welcomeText: {
    fontSize: 14,
    marginTop: 4,
  },
  logoutButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    width: (width - 44) / 2,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  chartCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 150,
  },
  chartBar: {
    alignItems: 'center',
    flex: 1,
  },
  barContainer: {
    height: 100,
    width: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 10,
    marginTop: 8,
  },
  barValue: {
    fontSize: 9,
    marginTop: 2,
  },
  quickStats: {
    padding: 20,
    borderRadius: 16,
  },
  quickStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  quickStatLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  quickStatDivider: {
    width: 1,
    height: 40,
  },
  emptyState: {
    padding: 40,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
  },
  purchaseCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  purchaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  orderDate: {
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  purchaseItems: {
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
  },
  itemQty: {
    fontSize: 13,
    marginHorizontal: 12,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
  },
  purchaseFooter: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  ordersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  orderCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  orderStatsCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  orderStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  orderStatItem: {
    alignItems: 'center',
  },
  orderStatValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
  },
  orderStatLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  itemsBreakdown: {
    padding: 20,
    borderRadius: 16,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  breakdownRank: {
    fontSize: 14,
    fontWeight: '700',
    width: 30,
  },
  breakdownName: {
    fontSize: 14,
    flex: 1,
  },
  breakdownRight: {
    alignItems: 'flex-end',
  },
  breakdownQty: {
    fontSize: 13,
  },
  breakdownTotal: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
});

