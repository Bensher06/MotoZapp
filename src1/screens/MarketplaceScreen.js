import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../contexts/CartContext';
import { useTheme } from '../contexts/ThemeContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { getProducts, getAllShops } from '../utils/supabaseRest';

export default function MarketplaceScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeShop, setActiveShop] = useState('all');
  
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [productsData, shopsData] = await Promise.all([
        getProducts().catch(() => []),
        getAllShops().catch(() => []),
      ]);
      
      // Map products with shop information
      const mappedProducts = (productsData || []).map((product) => {
        const shop = shopsData?.find((s) => s.id === product.shop_id);
        return {
          id: product.id,
          name: product.name,
          description: product.description || '',
          price: parseFloat(product.price) || 0,
          category: product.category || 'General',
          brand: product.brand || '',
          image_url: product.image_url || null,
          quantity: product.quantity || 0,
          stock: product.quantity || 0, // Use quantity as stock for compatibility
          ratings: parseFloat(product.ratings) || 0,
          ratings_count: product.ratings_count || 0,
          status: product.status || 'active',
          shop_id: product.shop_id,
          shop_name: shop?.name || 'Unknown Shop',
          created_at: product.created_at,
        };
      });
      
      setProducts(mappedProducts);
      setShops(shopsData || []);
    } catch (error) {
      console.warn('Failed to fetch marketplace data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  // Get unique categories from products
  const categories = useMemo(() => {
    const cats = new Set();
    products.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeShop !== 'all' && p.shop_id !== activeShop) return false;

      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        p.shop_name.toLowerCase().includes(term)
      );
    });
  }, [search, activeCategory, activeShop, products]);

  const activeShopObj =
    activeShop === 'all' ? null : shops.find((s) => s.id === activeShop);

  const topPad =
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 12;

  if (loading && products.length === 0) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading products...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.header}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: topPad }}
        horizontal={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>Marketplace</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Browse parts and accessories from nearby partner shops.
        </Text>

        <TextInput
          style={[
            styles.search,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
          placeholder="Search parts (e.g. tire, oil, spark plug)"
          placeholderTextColor="#6b7280"
          value={search}
          onChangeText={setSearch}
        />

        {categories.length > 0 && (
          <>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Categories</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.row}
            >
              <TouchableOpacity
                style={[
                  styles.chip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  activeCategory === 'all' && styles.chipActive,
                ]}
                onPress={() => setActiveCategory('all')}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textSecondary },
                    activeCategory === 'all' && styles.chipTextActive,
                  ]}
                >
                  All
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                    activeCategory === cat && styles.chipActive,
                  ]}
                  onPress={() => setActiveCategory(cat)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: colors.textSecondary },
                      activeCategory === cat && styles.chipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {shops.length > 0 && (
          <>
            <Text style={[styles.label, { marginTop: 12, color: colors.textSecondary }]}>
              Shops
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.row}
            >
              <TouchableOpacity
                style={[
                  styles.chip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  activeShop === 'all' && styles.chipActive,
                ]}
                onPress={() => setActiveShop('all')}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textSecondary },
                    activeShop === 'all' && styles.chipTextActive,
                  ]}
                >
                  All shops
                </Text>
              </TouchableOpacity>
              {shops.map((shop) => (
                <TouchableOpacity
                  key={shop.id}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                    activeShop === shop.id && styles.chipActive,
                  ]}
                  onPress={() => setActiveShop(shop.id)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: colors.textSecondary },
                      activeShop === shop.id && styles.chipTextActive,
                    ]}
                  >
                    {shop.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {activeShopObj && (
          <View
            style={[
              styles.shopHighlight,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.shopName, { color: colors.textPrimary }]}>
              {activeShopObj.name}
            </Text>
            <Text style={[styles.shopMeta, { color: colors.textMuted }]}>
              {activeShopObj.average_rating?.toFixed(1) || '0.0'} ★ • {activeShopObj.ratings_count || 0} reviews
            </Text>
          </View>
        )}
      </ScrollView>

      <FlatList
        key="products-grid"
        numColumns={2}
        contentContainerStyle={styles.list}
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.columnWrapper}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {loading ? 'Loading products...' : 'No products match your filters. Try changing the shop, category, or search term.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('ProductDetail', { product: item })}
              activeOpacity={0.7}
            >
              {item.image_url && (
                <Image
                  source={{ uri: item.image_url }}
                  style={styles.productImage}
                  resizeMode="cover"
                />
              )}
              {item.quantity === 0 && (
                <View style={styles.outOfStockOverlay}>
                  <Text style={styles.outOfStockText}>Out of Stock</Text>
                </View>
              )}
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
                {item.name}
              </Text>
              {item.description && (
                <Text style={[styles.description, { color: colors.textMuted }]} numberOfLines={2}>
                  {item.description}
                </Text>
              )}
              <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                {item.category}
              </Text>
              <View style={styles.priceRow}>
                <View style={styles.priceContainer}>
                  <Text style={[styles.price, { color: colors.primary }]}>
                    ₱{item.price.toLocaleString()}
                  </Text>
                  {item.brand && (
                    <Text style={[styles.brand, { color: colors.textMuted }]} numberOfLines={1}>
                      {item.brand}
                    </Text>
                  )}
                </View>
              </View>
              {item.ratings > 0 && (
                <View style={styles.ratingRow}>
                  <Text style={[styles.ratingText, { color: colors.textMuted }]}>
                    ⭐ {item.ratings.toFixed(1)}
                  </Text>
                </View>
              )}
              {item.quantity !== undefined && item.quantity <= 5 && item.quantity > 0 && (
                <Text style={[styles.lowStock, { color: '#f59e0b' }]}>
                  Only {item.quantity} left
                </Text>
              )}
              <View style={styles.viewDetails}>
                <Text style={[styles.viewDetailsText, { color: colors.primary }]}>
                  View Details
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    maxHeight: 300,
  },
  title: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    color: '#9ca3af',
    marginBottom: 10,
    fontSize: 13,
  },
  search: {
    backgroundColor: '#020617',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1f2937',
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: 'white',
    fontSize: 13,
    marginBottom: 10,
  },
  label: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  chipText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
  },
  chipTextActive: {
    color: 'white',
  },
  shopHighlight: {
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    borderWidth: 1,
  },
  shopName: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  shopMeta: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 4,
  },
  list: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 24,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    marginHorizontal: 4,
    flex: 1,
    maxWidth: '48%',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 140,
    borderRadius: 8,
    marginBottom: 8,
  },
  outOfStockOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
  },
  outOfStockText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  name: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 4,
    lineHeight: 18,
  },
  description: {
    color: '#9ca3af',
    fontSize: 11,
    marginBottom: 4,
    lineHeight: 14,
  },
  meta: {
    color: '#9ca3af',
    fontSize: 10,
    marginBottom: 6,
  },
  priceRow: {
    marginBottom: 6,
  },
  priceContainer: {
    flex: 1,
  },
  price: {
    color: '#facc15',
    fontSize: 16,
    fontWeight: '700',
  },
  brand: {
    fontSize: 10,
    marginTop: 2,
  },
  stock: {
    fontSize: 11,
  },
  ratingRow: {
    marginBottom: 6,
  },
  ratingText: {
    fontSize: 11,
  },
  lowStock: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 6,
  },
  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 8,
    gap: 4,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#6b7280',
    textAlign: 'center',
    fontSize: 14,
  },
});
