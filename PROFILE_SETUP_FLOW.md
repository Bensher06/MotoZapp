# Profile Setup Flow - Fixed Logic

## Overview
This document explains the fixed login and profile setup flow for customers.

## Flow Diagram

```
1. User Signs Up
   ↓
   Creates account with email/password
   ↓
   needs_setup = true (in database)
   ↓
   Navigates to ProfileSetupScreen

2. User Completes Profile
   ↓
   Fills all required fields
   ↓
   Saves to database with needs_setup = false
   ↓
   Updates local state with needsSetup = false
   ↓
   Navigates to Main (Customer Home)

3. User Logs Out
   ↓
   Clears local state

4. User Logs In Again
   ↓
   Checks needs_setup from database first
   ↓
   If needs_setup = false → Navigate to Main
   ↓
   If needs_setup = true or null → Check required fields
   ↓
   If fields complete → needsSetup = false → Navigate to Main
   ↓
   If fields incomplete → needsSetup = true → Navigate to ProfileSetupScreen
```

## Database Columns Required

The following columns must exist in the `profiles` table:

### Name Fields
- `full_name` (TEXT) - Full name for backward compatibility
- `first_name` (TEXT) - First name
- `middle_initial` (TEXT) - Middle initial
- `last_name` (TEXT) - Last name

### Contact Fields
- `phone` (TEXT) - Mobile number

### Address Fields
- `address` (TEXT) - Complete address string
- `street_address` (TEXT) - Street address/house number
- `region` (TEXT) - Region name
- `province` (TEXT) - Province name
- `city` (TEXT) - City/Municipality name
- `barangay` (TEXT) - Barangay name

### Vehicle Fields
- `vehicle` (TEXT) - Complete vehicle string (backward compatibility)
- `vehicle_brand` (TEXT) - Vehicle brand
- `vehicle_model` (TEXT) - Vehicle model
- `vehicle_year` (INTEGER) - Vehicle year

### Status Fields
- `needs_setup` (BOOLEAN) - **Critical!** Must be set to `false` when profile is complete

## SQL Setup

Run `ADD_PROFILE_COLUMNS.sql` in Supabase Dashboard → SQL Editor to ensure all columns exist.

## Key Changes Made

### 1. AuthContext.js - `login()` function
- **Before**: Only calculated `needsSetup` based on field checks
- **After**: Checks `needs_setup` from database first, then falls back to field checks
- **Result**: If database says profile is complete, user goes directly to home page

### 2. AuthContext.js - `completeProfile()` function
- **Before**: Did not set `needs_setup = false` in database
- **After**: Explicitly sets `needs_setup = false` in database
- **Result**: Profile completion is persisted in database, not just local state

### 3. AuthContext.js - `signup()` function
- **Before**: Did not set `needs_setup` in database
- **After**: Explicitly sets `needs_setup = true` when creating account
- **Result**: New accounts are properly marked as needing setup

### 4. Column Names
- **Before**: Mixed camelCase and snake_case
- **After**: Uses snake_case for all database columns
- **Result**: Consistent with database conventions

## Testing Checklist

- [ ] Run `ADD_PROFILE_COLUMNS.sql` in Supabase
- [ ] Create a new account → Should navigate to ProfileSetupScreen
- [ ] Complete profile → Should navigate to Main (Customer Home)
- [ ] Log out → Should clear local state
- [ ] Log in again → Should navigate directly to Main (NOT ProfileSetupScreen)
- [ ] Check database → `needs_setup` should be `false` for completed profiles
- [ ] Check database → All profile fields should be saved correctly

## Troubleshooting

### User still sees ProfileSetupScreen after completing profile
1. Check database: `SELECT needs_setup FROM profiles WHERE email = 'user@example.com';`
2. Should be `false`, if not, the update failed
3. Check browser console for errors during profile completion

### Profile data not saving
1. Check that all columns exist in database (run `ADD_PROFILE_COLUMNS.sql`)
2. Check browser console for column errors
3. Verify column names match exactly (case-sensitive)

### Login always shows ProfileSetupScreen
1. Check database: `needs_setup` should be `false` for completed profiles
2. Check login function is reading `needs_setup` from database
3. Verify field checks are working correctly

