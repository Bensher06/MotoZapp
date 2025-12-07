# Supabase Setup Guide for Mechanic Verification

## 🔴 Issues Found:
1. Missing database columns in `profiles` table
2. Missing storage bucket `mechanic-verification`

---

## 📊 Step 1: Add Missing Columns to `profiles` Table

Go to **Supabase Dashboard → SQL Editor** and run this SQL:

```sql
-- Add address-related columns
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS street_address TEXT,
ADD COLUMN IF NOT EXISTS region TEXT,
ADD COLUMN IF NOT EXISTS region_code TEXT,
ADD COLUMN IF NOT EXISTS province TEXT,
ADD COLUMN IF NOT EXISTS province_code TEXT,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS city_code TEXT,
ADD COLUMN IF NOT EXISTS barangay TEXT,
ADD COLUMN IF NOT EXISTS barangay_code TEXT,
ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS birthday TEXT,
ADD COLUMN IF NOT EXISTS government_id_type TEXT,
ADD COLUMN IF NOT EXISTS government_id_url TEXT,
ADD COLUMN IF NOT EXISTS has_drivers_license BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS has_national_id BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS previous_workplaces TEXT,
ADD COLUMN IF NOT EXISTS training_certificates TEXT,
ADD COLUMN IF NOT EXISTS selfie_with_id_url TEXT,
ADD COLUMN IF NOT EXISTS works_in_shop BOOLEAN,
ADD COLUMN IF NOT EXISTS shop_name TEXT,
ADD COLUMN IF NOT EXISTS shop_address TEXT,
ADD COLUMN IF NOT EXISTS shop_contact TEXT,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'not_started',
ADD COLUMN IF NOT EXISTS verification_submitted_at TIMESTAMP WITH TIME ZONE;

-- Update existing address column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'address'
  ) THEN
    ALTER TABLE profiles ADD COLUMN address TEXT;
  END IF;
END $$;
```

### ✅ Verify Columns Added:
After running the SQL, check in **Supabase Dashboard → Table Editor → profiles** that these columns exist:
- ✅ `street_address`
- ✅ `region`, `region_code`
- ✅ `province`, `province_code`
- ✅ `city`, `city_code`
- ✅ `barangay`, `barangay_code`
- ✅ `latitude`, `longitude`
- ✅ `birthday`
- ✅ `government_id_type`, `government_id_url`
- ✅ `has_drivers_license`, `has_national_id`
- ✅ `previous_workplaces`, `training_certificates`
- ✅ `selfie_with_id_url`
- ✅ `works_in_shop`, `shop_name`, `shop_address`, `shop_contact`
- ✅ `verification_status`, `verification_submitted_at`

---

## 🗂️ Step 2: Create Storage Bucket

Go to **Supabase Dashboard → Storage** and create a new bucket:

### Bucket Settings:
- **Name:** `mechanic-verification`
- **Public:** ✅ **Yes** (checked) - So images can be accessed via URL
- **File size limit:** 5 MB (or your preference)
- **Allowed MIME types:** 
  - `image/jpeg`
  - `image/png`
  - `image/jpg`

### Steps:
1. Click **"New bucket"** button
2. Enter name: `mechanic-verification`
3. Check **"Public bucket"** ✅
4. Click **"Create bucket"**

### Set Bucket Policies (Optional but Recommended):

Go to **Storage → Policies** and add these policies for the `mechanic-verification` bucket:

**Policy 1: Allow authenticated users to upload**
```sql
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'mechanic-verification');
```

**Policy 2: Allow public read access**
```sql
CREATE POLICY "Allow public read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'mechanic-verification');
```

**Policy 3: Allow users to update their own files**
```sql
CREATE POLICY "Allow users to update own files"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'mechanic-verification');
```

---

## 🔄 Step 3: Refresh Schema Cache (If Needed)

If you still get column errors after adding them, refresh the PostgREST schema cache:

### Method 1: Using SQL (Recommended)
1. Go to **Supabase Dashboard → SQL Editor**
2. Run this command:
```sql
NOTIFY pgrst, 'reload schema';
```
3. You should see a success message
4. Wait a few seconds, then try the verification form again

### Method 2: Alternative (If Method 1 doesn't work)
Sometimes the cache refreshes automatically. If you still see errors:
1. Wait 1-2 minutes after adding columns
2. Try the verification form again
3. The cache should refresh automatically

---

## ✅ Verification Checklist

After completing the steps above:

- [ ] All columns added to `profiles` table
- [ ] `mechanic-verification` bucket created and set to public
- [ ] Storage policies configured (optional)
- [ ] Schema cache refreshed (if needed)
- [ ] Test the mechanic verification form

---

## 🧪 Test the Setup

1. Open your mobile app
2. Go to Mechanic Signup → Verification
3. Fill out the form and upload images
4. Submit verification
5. Check Supabase:
   - **Table Editor → profiles** - Should see verification data
   - **Storage → mechanic-verification** - Should see uploaded images

---

## 📝 Notes

- The `verification_status` column defaults to `'not_started'` and will be set to `'pending'` when submitted
- Images are uploaded to the `mechanic-verification` bucket
- GPS coordinates (latitude/longitude) are optional but saved if captured
- All address fields are optional except the complete address string

---

## 🆘 Troubleshooting

**Error: "Bucket not found"**
- Make sure the bucket name is exactly `mechanic-verification` (lowercase, with hyphen)
- Check that the bucket is created in Storage

**Error: "Column not found"**
- Run the SQL again to add missing columns
- Refresh the schema cache
- Check column names match exactly (case-sensitive)

**Images not uploading**
- Verify bucket is set to **Public**
- Check storage policies allow uploads
- Verify file size is under the limit

