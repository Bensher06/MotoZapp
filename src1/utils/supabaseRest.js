// Lightweight Supabase REST helper using fetch, to avoid supabase-js bundler issues.

const SUPABASE_URL = 'https://cpxbcorlniggftfrnvzf.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNweGJjb3JsbmlnZ2Z0ZnJudnpmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3NDE3MjgsImV4cCI6MjA4MDMxNzcyOH0.LP7JSUo1Lc3J3n1bplUn-O5Hl7PB47oZJHUyRzCk_YI';

const BASE_HEADERS = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

export async function getBookings(customerEmail) {
  let url = `${SUPABASE_URL}/rest/v1/bookings?select=*`;
  if (customerEmail) {
    url += `&customer_email=eq.${encodeURIComponent(customerEmail)}`;
  }
  const res = await fetch(url, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getBookings failed: ${res.status} ${text}`);
  }
  return res.json();
}

export async function insertBooking(row) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]), // PostgREST accepts array for insert
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase insertBooking failed: ${res.status} ${text}`);
  }
  // Some PostgREST setups return 201 with an empty body even when using
  // Prefer: return=representation. Handle both cases safely.
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function updateBookingStatus(id, statusOrPatch) {
  const patch =
    typeof statusOrPatch === 'string'
      ? { status: statusOrPatch }
      : statusOrPatch;

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/bookings?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: BASE_HEADERS,
      body: JSON.stringify(patch),
    },
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase updateBookingStatus failed: ${res.status} ${text}`);
  }
  // We don't currently need the updated row in the client.
  return null;
}

/**
 * Delete a booking from Supabase
 * @param {string} id - Booking ID
 */
export async function deleteBooking(id) {
  const query = `id=eq.${encodeURIComponent(id)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?${query}`, {
    method: 'DELETE',
    headers: BASE_HEADERS,
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase deleteBooking failed: ${res.status} ${text}`);
  }
  
  return null;
}

export async function findMechanicByEmail(email) {
  // Filter by role=mechanic to ensure only mechanics can login through mechanic portal
  const query = `email=eq.${encodeURIComponent(email)}&role=eq.mechanic&select=*`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase findMechanicByEmail failed: ${res.status} ${text}`);
  }
  return res.json();
}

export async function insertMechanicProfile(profile) {
  // Only send columns we know exist in the `profiles` table to avoid
  // Postgres "column does not exist" errors when inserting mechanics.
  const row = {
    email: profile.email,
    password: profile.password,
    full_name: profile.full_name ?? null,
    phone: profile.phone ?? null,
    role: 'mechanic',
    specialty: profile.specialty ?? null,
    experience: profile.experience ?? null,
    availability: profile.availability ?? false,
    verification_status: profile.verification_status ?? 'not_started',
    needs_setup: profile.needs_setup ?? true,
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify([row]),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase insertMechanicProfile failed: ${res.status} ${text}`);
  }
  return res.json();
}

export async function updateMechanicProfile(email, updates) {
  const query = `email=eq.${encodeURIComponent(email)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
    method: 'PATCH',
    headers: BASE_HEADERS,
    body: JSON.stringify(updates),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase updateMechanicProfile failed: ${res.status} ${text}`);
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Upload an image file to Supabase Storage
 * @param {string} localUri - Local file URI (from ImagePicker)
 * @param {string} bucketName - Storage bucket name (default: 'avatars')
 * @param {string} fileName - File name to save as (default: auto-generated)
 * @returns {Promise<string>} Public URL of the uploaded image
 */
export async function uploadImageToStorage(localUri, bucketName = 'avatars', fileName = null) {
  try {
    // Generate unique filename if not provided
    if (!fileName) {
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 15);
      const extension = localUri.split('.').pop() || 'jpg';
      fileName = `mechanic-${timestamp}-${random}.${extension}`;
    }

    // Read the file as blob
    const response = await fetch(localUri);
    const blob = await response.blob();

    // Upload to Supabase Storage
    const filePath = `${fileName}`;
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${bucketName}/${filePath}`;
    
    const uploadRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': blob.type || 'image/jpeg',
        'x-upsert': 'true', // Overwrite if exists
      },
      body: blob,
    });

    if (!uploadRes.ok) {
      const errorText = await uploadRes.text();
      throw new Error(`Upload failed: ${uploadRes.status} ${errorText}`);
    }

    // Get public URL
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucketName}/${filePath}`;
    return publicUrl;
  } catch (error) {
    console.error('Failed to upload image:', error);
    throw error;
  }
}

export async function findCustomerByEmail(email) {
  const query = `email=eq.${encodeURIComponent(
    email,
  )}&role=eq.customer&select=*`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Supabase findCustomerByEmail failed: ${res.status} ${text}`,
    );
  }
  return res.json();
}

export async function insertCustomerProfile(profile) {
  const row = { ...profile, role: 'customer' };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify([row]),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Supabase insertCustomerProfile failed: ${res.status} ${text}`,
    );
  }
  // We don't need the response body here; avoid JSON parse errors if empty.
  return null;
}

export async function updateCustomerProfile(email, updates) {
  if (!email) {
    throw new Error('Email is required to update customer profile');
  }

  const query = `email=eq.${encodeURIComponent(email)}`;
  const url = `${SUPABASE_URL}/rest/v1/profiles?${query}`;
  
  console.log('Updating customer profile:', {
    email,
    url,
    updates: JSON.stringify(updates, null, 2),
  });

  const res = await fetch(url, {
    method: 'PATCH',
    headers: BASE_HEADERS,
    body: JSON.stringify(updates),
  });

  const text = await res.text();
  
  if (!res.ok) {
    console.error('Profile update failed:', {
      status: res.status,
      statusText: res.statusText,
      error: text,
    });
    throw new Error(
      `Supabase updateCustomerProfile failed: ${res.status} ${text}`,
    );
  }

  // Try to parse response, but don't fail if it's empty
  let result = null;
  if (text) {
    try {
      result = JSON.parse(text);
      console.log('Profile update successful:', result);
    } catch (e) {
      console.warn('Could not parse response, but update may have succeeded:', text);
    }
  } else {
    console.log('Profile update successful (empty response)');
  }

  return result;
}

// ============ Live Mechanic Availability APIs ============

/**
 * Fetch all mechanics (profiles with role = 'mechanic')
 */
export async function getAllMechanics() {
  const query = `role=eq.mechanic&select=*`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getAllMechanics failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Update mechanic's online status and GPS coordinates
 * @param {string} email - Mechanic's email
 * @param {boolean} isOnline - Whether mechanic is online
 * @param {number|null} latitude - GPS latitude (null if going offline)
 * @param {number|null} longitude - GPS longitude (null if going offline)
 */
export async function updateMechanicAvailability(email, isOnline, latitude = null, longitude = null) {
  const updates = {
    is_online: isOnline,
    latitude: latitude,
    longitude: longitude,
    last_online_at: new Date().toISOString(),
  };

  const query = `email=eq.${encodeURIComponent(email)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
    method: 'PATCH',
    headers: BASE_HEADERS,
    body: JSON.stringify(updates),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase updateMechanicAvailability failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ============ Mechanic Reviews APIs ============

/**
 * Insert a review for a mechanic
 * @param {object} review - The review data
 * @param {string} review.mechanic_email - The mechanic's email
 * @param {string} review.customer_email - The customer's email
 * @param {string} review.customer_name - The customer's name
 * @param {number} review.rating - Rating from 1-5
 * @param {string} review.comment - Review comment
 * @param {string} review.booking_id - The booking ID this review is for
 */
export async function insertMechanicReview(review) {
  const row = {
    mechanic_email: review.mechanic_email,
    customer_email: review.customer_email,
    customer_name: review.customer_name || 'Anonymous',
    rating: review.rating,
    comment: review.comment || '',
    booking_id: review.booking_id || null,
    created_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/mechanic_reviews`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase insertMechanicReview failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Get all reviews for a mechanic
 * @param {string} mechanicEmail - The mechanic's email
 */
export async function getMechanicReviews(mechanicEmail) {
  const query = `mechanic_email=eq.${encodeURIComponent(mechanicEmail)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/mechanic_reviews?${query}`, {
    headers: BASE_HEADERS,
  });
  
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getMechanicReviews failed: ${res.status} ${text}`);
  }
  
  return res.json();
}

/**
 * Update mechanic's average rating based on all their reviews
 * @param {string} mechanicEmail - The mechanic's email
 */
export async function updateMechanicAverageRating(mechanicEmail) {
  try {
    const reviews = await getMechanicReviews(mechanicEmail);
    if (reviews && reviews.length > 0) {
      const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
      const avgRating = totalRating / reviews.length;
      await updateMechanicProfile(mechanicEmail, { 
        rating: Math.round(avgRating * 10) / 10,
        total_reviews: reviews.length 
      });
    }
  } catch (e) {
    console.warn('Failed to update mechanic average rating', e);
  }
}

// ============ Booking Workflow APIs ============

/**
 * Get all pending bookings (for mechanics to see available jobs)
 */
export async function getPendingBookings() {
  const query = `status=eq.pending&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getPendingBookings failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Get booking by ID
 */
export async function getBookingById(id) {
  const query = `id=eq.${encodeURIComponent(id)}&select=*`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getBookingById failed: ${res.status} ${text}`);
  }
  const data = await res.json();
  return data?.[0] || null;
}

// ============ Booking Messages APIs ============

/**
 * Insert a message for a booking
 */
export async function insertBookingMessage(message) {
  const row = {
    booking_id: message.booking_id,
    sender_type: message.sender_type, // 'customer' or 'mechanic'
    sender_email: message.sender_email,
    sender_name: message.sender_name || 'User',
    message: message.message,
    message_type: message.message_type || 'text', // 'text', 'price_quote', 'status_update'
    price_amount: message.price_amount || null,
    created_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/booking_messages`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase insertBookingMessage failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Get all messages for a booking
 */
export async function getBookingMessages(bookingId) {
  const query = `booking_id=eq.${encodeURIComponent(bookingId)}&select=*&order=created_at.asc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/booking_messages?${query}`, {
    headers: BASE_HEADERS,
  });
  
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getBookingMessages failed: ${res.status} ${text}`);
  }
  
  return res.json();
}

// ============ Mechanic Earnings APIs ============

/**
 * Insert earnings record for a mechanic
 */
export async function insertMechanicEarning(earning) {
  const row = {
    mechanic_email: earning.mechanic_email,
    booking_id: earning.booking_id,
    amount: earning.amount,
    description: earning.description || '',
    created_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/mechanic_earnings`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase insertMechanicEarning failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Get all earnings for a mechanic
 */
export async function getMechanicEarnings(mechanicEmail) {
  const query = `mechanic_email=eq.${encodeURIComponent(mechanicEmail)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/mechanic_earnings?${query}`, {
    headers: BASE_HEADERS,
  });
  
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getMechanicEarnings failed: ${res.status} ${text}`);
  }
  
  return res.json();
}

// ============ Shops/Stores APIs ============

/**
 * Get top rated shops from the shops table
 * @param {number} limit - Maximum number of shops to return (default: 5)
 */
export async function getTopRatedShops(limit = 5) {
  const query = `select=*&order=average_rating.desc.nullslast&limit=${limit}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shops?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getTopRatedShops failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Get shop by ID
 * @param {string} shopId - Shop ID (UUID)
 */
export async function getShopById(shopId) {
  const query = `id=eq.${encodeURIComponent(shopId)}&select=*`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shops?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getShopById failed: ${res.status} ${text}`);
  }
  const data = await res.json();
  return data?.[0] || null;
}

/**
 * Get all shops
 */
export async function getAllShops() {
  const query = `select=*&order=rating.desc.nullslast`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shops?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getAllShops failed: ${res.status} ${text}`);
  }
  return res.json();
}

// ============ Shop Reviews APIs ============

/**
 * Get all reviews for a shop
 * @param {string} shopId - Shop ID (UUID)
 */
export async function getShopReviews(shopId) {
  const query = `shop_id=eq.${encodeURIComponent(shopId)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shop_reviews?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getShopReviews failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Insert a review for a shop
 * @param {object} review - Review data
 */
export async function insertShopReview(review) {
  const row = {
    shop_id: review.shop_id,
    customer_email: review.customer_email,
    customer_name: review.customer_name || 'Anonymous',
    rating: review.rating,
    comment: review.comment || '',
    created_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shop_reviews`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase insertShopReview failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ============ Products APIs ============

/**
 * Get all products
 * @param {string} shopId - Optional shop ID to filter products
 */
export async function getProducts(shopId = null) {
  let query = `select=*&order=created_at.desc`;
  if (shopId) {
    query = `shop_id=eq.${encodeURIComponent(shopId)}&${query}`;
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/products?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getProducts failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Get products by shop ID
 * @param {string} shopId - Shop ID (UUID)
 */
export async function getShopProducts(shopId) {
  const query = `shop_id=eq.${encodeURIComponent(shopId)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/products?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getShopProducts failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Insert a new product
 * @param {object} product - Product data
 */
export async function insertProduct(product) {
  const row = {
    shop_id: product.shop_id,
    name: product.name,
    description: product.description || '',
    price: product.price,
    category: product.category || 'General',
    image_url: product.image_url || null,
    stock: product.stock || 0,
    created_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/products`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase insertProduct failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ============ Cart Items APIs ============

/**
 * Get cart items for a customer
 * @param {string} customerEmail - Customer email
 */
export async function getCartItems(customerEmail) {
  const query = `customer_email=eq.${encodeURIComponent(customerEmail)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cart_items?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getCartItems failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Add or update item in cart
 * @param {object} item - Cart item data
 */
export async function upsertCartItem(item) {
  const row = {
    customer_email: item.customer_email,
    product_id: item.product_id,
    product_name: item.product_name,
    product_price: item.product_price,
    product_image: item.product_image || null,
    shop_id: item.shop_id || null,
    shop_name: item.shop_name || null,
    brand: item.brand || null,
    category: item.category || null,
    quantity: item.quantity,
    updated_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cart_items`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation,resolution=merge-duplicates',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase upsertCartItem failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Update cart item quantity
 * @param {string} customerEmail - Customer email
 * @param {string} productId - Product ID
 * @param {number} quantity - New quantity
 */
export async function updateCartItemQuantity(customerEmail, productId, quantity) {
  const query = `customer_email=eq.${encodeURIComponent(customerEmail)}&product_id=eq.${encodeURIComponent(productId)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cart_items?${query}`, {
    method: 'PATCH',
    headers: BASE_HEADERS,
    body: JSON.stringify({ quantity, updated_at: new Date().toISOString() }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase updateCartItemQuantity failed: ${res.status} ${text}`);
  }
  return null;
}

/**
 * Remove item from cart
 * @param {string} customerEmail - Customer email
 * @param {string} productId - Product ID
 */
export async function removeCartItem(customerEmail, productId) {
  const query = `customer_email=eq.${encodeURIComponent(customerEmail)}&product_id=eq.${encodeURIComponent(productId)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cart_items?${query}`, {
    method: 'DELETE',
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase removeCartItem failed: ${res.status} ${text}`);
  }
  return null;
}

/**
 * Clear all cart items for a customer
 * @param {string} customerEmail - Customer email
 */
export async function clearCartItems(customerEmail) {
  const query = `customer_email=eq.${encodeURIComponent(customerEmail)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cart_items?${query}`, {
    method: 'DELETE',
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase clearCartItems failed: ${res.status} ${text}`);
  }
  return null;
}

// ============ Orders APIs ============

/**
 * Create a new order
 * @param {object} order - Order data
 */
export async function createOrder(order) {
  const row = {
    customer_email: order.customer_email,
    customer_name: order.customer_name,
    total_amount: order.total_amount,
    items: order.items, // JSON array of products
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  
  const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
    method: 'POST',
    headers: {
      ...BASE_HEADERS,
      Prefer: 'return=representation',
    },
    body: JSON.stringify([row]),
  });
  
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase createOrder failed: ${res.status} ${text}`);
  }
  
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Get orders for a customer
 * @param {string} customerEmail - Customer email
 */
export async function getCustomerOrders(customerEmail) {
  const query = `customer_email=eq.${encodeURIComponent(customerEmail)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getCustomerOrders failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Update order status
 * @param {string} orderId - Order ID
 * @param {string} status - New status
 */
export async function updateOrderStatus(orderId, status) {
  const query = `id=eq.${encodeURIComponent(orderId)}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?${query}`, {
    method: 'PATCH',
    headers: BASE_HEADERS,
    body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase updateOrderStatus failed: ${res.status} ${text}`);
  }
  return null;
}

/**
 * Get all orders (for store owner dashboard)
 */
export async function getAllOrders() {
  const query = `select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getAllOrders failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Get orders for a specific shop
 * @param {string} shopId - Shop ID
 */
export async function getShopOrders(shopId) {
  const query = `shop_id=eq.${encodeURIComponent(shopId)}&select=*&order=created_at.desc`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getShopOrders failed: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Get shop by owner email
 * @param {string} email - Owner email
 */
export async function getShopByOwnerEmail(email) {
  const query = `owner_email=eq.${encodeURIComponent(email)}&select=*`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shops?${query}`, {
    headers: BASE_HEADERS,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase getShopByOwnerEmail failed: ${res.status} ${text}`);
  }
  const data = await res.json();
  return data?.[0] || null;
}




