# How to View Bookings in Supabase

## Method 1: Using SQL Editor (Recommended)

1. Go to **Supabase Dashboard** → https://supabase.com/dashboard
2. Select your project
3. Click **SQL Editor** in the left sidebar
4. Run this query to see all pending bookings:

```sql
SELECT 
  id, 
  status, 
  customer_name, 
  customer_email,
  type, 
  location_description,
  notes,
  created_at 
FROM bookings 
WHERE status = 'pending'
ORDER BY created_at DESC;
```

## Method 2: Using Table Editor

1. Go to **Supabase Dashboard**
2. Click **Table Editor** in the left sidebar
3. Click on the **bookings** table
4. You'll see all bookings in the table
5. You can filter by status using the filter button

## Method 3: Check Specific Booking

To check a specific booking by ID:

```sql
SELECT * FROM bookings WHERE id = 'YOUR_BOOKING_ID';
```



