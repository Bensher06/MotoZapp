-- SQL Query to check profiles table structure
-- Run this in Supabase Dashboard → SQL Editor

-- Check all columns in profiles table
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;

-- Check if needs_setup column exists and its type
SELECT 
    column_name, 
    data_type
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('needs_setup', 'needsSetup');

-- Check sample data to see column names being used
SELECT 
    email,
    full_name,
    firstName,
    middleInitial,
    lastName,
    phone,
    address,
    region,
    province,
    city,
    barangay,
    street_address,
    vehicle,
    vehicle_brand,
    vehicle_model,
    vehicle_year,
    needs_setup,
    role
FROM profiles 
WHERE role = 'customer' 
LIMIT 1;

