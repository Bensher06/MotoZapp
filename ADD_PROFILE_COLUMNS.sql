-- SQL to add missing columns to profiles table for customer profile setup
-- Run this in Supabase Dashboard → SQL Editor

-- Add name columns (if they don't exist)
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS middle_initial TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT;

-- Add address columns (if they don't exist)
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS street_address TEXT,
ADD COLUMN IF NOT EXISTS region TEXT,
ADD COLUMN IF NOT EXISTS province TEXT,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS barangay TEXT;

-- Add vehicle columns (if they don't exist)
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS vehicle_brand TEXT,
ADD COLUMN IF NOT EXISTS vehicle_model TEXT,
ADD COLUMN IF NOT EXISTS vehicle_year INTEGER;

-- Ensure needs_setup column exists (should already exist, but just in case)
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS needs_setup BOOLEAN DEFAULT true;

-- Verify columns were added
SELECT 
    column_name, 
    data_type
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'first_name', 
    'middle_initial', 
    'last_name',
    'street_address',
    'region',
    'province',
    'city',
    'barangay',
    'vehicle_brand',
    'vehicle_model',
    'vehicle_year',
    'needs_setup'
)
ORDER BY column_name;

