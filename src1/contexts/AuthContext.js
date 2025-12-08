import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  findCustomerByEmail,
  insertCustomerProfile,
  updateCustomerProfile,
} from '../utils/supabaseRest';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('motozapp-user');
        if (stored) {
          setUser(JSON.parse(stored));
        }
      } catch (e) {
        console.warn('Failed to load user from storage', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persistUser = async (value) => {
    setUser(value);
    if (value) {
      await AsyncStorage.setItem('motozapp-user', JSON.stringify(value));
    } else {
      await AsyncStorage.removeItem('motozapp-user');
    }
  };

  const login = async ({ email, password }) => {
    // Lookup customer in Supabase by email
    const rows = await findCustomerByEmail(email);
    if (!rows || rows.length === 0) {
      throw new Error('NO_ACCOUNT');
    }
    const row = rows[0];

    if (!row.password || row.password !== password) {
      throw new Error('INVALID_CREDENTIALS');
    }

    // Check needs_setup from database first (most reliable)
    // If needs_setup is explicitly set to false in DB, use that
    // Otherwise, calculate based on required fields
    let needsSetup = true;
    
    if (row.needs_setup === false || row.needsSetup === false) {
      // Database explicitly says profile is complete
      needsSetup = false;
    } else {
      // Check if profile setup is complete based on required fields
      // Required: firstName, lastName, phone, address (or region/province/city/barangay), vehicle_brand
      const hasName = (row.firstName && row.lastName) || (row.first_name && row.last_name);
      const hasPhone = !!row.phone;
      const hasAddress = !!(row.address || (row.region && row.province && row.city && row.barangay));
      const hasVehicle = !!(row.vehicle_brand || row.vehicle);
      
      // Profile is complete if all required fields are filled
      needsSetup = !(hasName && hasPhone && hasAddress && hasVehicle);
    }

    await persistUser({
      email: row.email,
      fullName: row.full_name || null,
      firstName: row.firstName || row.first_name || null,
      middleInitial: row.middleInitial || row.middle_initial || null,
      lastName: row.lastName || row.last_name || null,
      phone: row.phone || null,
      vehicle: row.vehicle || null,
      needsSetup,
    });
  };

  const signup = async ({ email, password }) => {
    // New accounts always need to complete their profile
    await AsyncStorage.setItem('motozapp-profile-complete', 'false');

    await persistUser({ email, needsSetup: true });

    // Create initial customer profile in Supabase with needs_setup = true
    try {
      await insertCustomerProfile({ 
        email, 
        password,
        needs_setup: true, // Explicitly set to true for new accounts
      });
    } catch (e) {
      console.warn('Failed to create customer profile in Supabase', e);
    }
  };

  const completeProfile = async (profileData) => {
    const email = (user && user.email) || profileData.email;

    if (!email) {
      console.error('No email available to update profile');
      throw new Error('EMAIL_REQUIRED');
    }

    // Build update object with snake_case column names for database
    const updates = {
      // Full name (for backward compatibility)
      full_name: profileData.fullName || null,
      // Individual name fields (use snake_case for database)
      first_name: profileData.firstName || null,
      middle_initial: profileData.middleInitial || null,
      last_name: profileData.lastName || null,
      // Contact
      phone: profileData.phone || null,
      // Address - complete and individual fields
      address: profileData.address || null,
      region: profileData.region || null,
      province: profileData.province || null,
      city: profileData.city || null,
      barangay: profileData.barangay || null,
      street_address: profileData.street_address || null,
      // Vehicle - complete and individual fields
      vehicle: profileData.vehicle || null,
      vehicle_brand: profileData.vehicle_brand || null,
      vehicle_model: profileData.vehicle_model || null,
      vehicle_year: profileData.vehicle_year || null,
      // Mark profile as complete - this is critical!
      needs_setup: false,
    };

    // Log what we're sending for debugging
    console.log('Updating profile with email:', email);
    console.log('Profile updates:', JSON.stringify(updates, null, 2));

    // Update customer profile in Supabase
    try {
      const result = await updateCustomerProfile(email, updates);
      console.log('Profile update successful:', result);
    } catch (e) {
      console.error('Failed to update customer profile in Supabase:', e);
      // Re-throw the error so the UI can handle it
      throw new Error(`PROFILE_UPDATE_FAILED: ${e.message}`);
    }

    // Mark profile as completed so future logins skip the setup screen
    await AsyncStorage.setItem('motozapp-profile-complete', 'true');

    // Update local user state with all profile data
    await persistUser({
      ...(user || {}),
      email: email,
      fullName: profileData.fullName || null,
      firstName: profileData.firstName || null,
      middleInitial: profileData.middleInitial || null,
      lastName: profileData.lastName || null,
      phone: profileData.phone || null,
      address: profileData.address || null,
      region: profileData.region || null,
      province: profileData.province || null,
      city: profileData.city || null,
      barangay: profileData.barangay || null,
      streetAddress: profileData.street_address || null,
      vehicle: profileData.vehicle || null,
      vehicleBrand: profileData.vehicle_brand || null,
      vehicleModel: profileData.vehicle_model || null,
      vehicleYear: profileData.vehicle_year || null,
      needsSetup: false, // Profile is now complete
    });
  };

  const logout = async () => {
    await persistUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        completeProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}


