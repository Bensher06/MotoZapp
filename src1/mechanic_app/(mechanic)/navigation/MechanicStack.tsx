import React from 'react';
import { Stack } from 'expo-router';

/**
 * MechanicStack centralizes all mechanic-related screens.
 * It is used by the Expo Router layout in app/(mechanic)/_layout.tsx.
 */
export const MechanicStack = () => {
  return (
    <Stack>
      <Stack.Screen
        name="login"
        options={{ title: 'Mechanic Login', headerShown: false }}
      />
      <Stack.Screen
        name="register"
        options={{ title: 'Mechanic Registration', headerShown: false }}
      />
      <Stack.Screen
        name="profile"
        options={{ title: 'Profile', headerShown: false }}
      />
      <Stack.Screen
        name="requests"
        options={{ title: 'Service Requests', headerShown: false }}
      />
      <Stack.Screen
        name="request-details"
        options={{ title: 'Request Details', headerShown: false }}
      />
      <Stack.Screen
        name="job-tracking"
        options={{ title: 'Job Tracking', headerShown: false }}
      />
      <Stack.Screen
        name="navigation"
        options={{ title: 'Navigation', headerShown: false }}
      />
      <Stack.Screen
        name="earnings"
        options={{ title: 'Earnings Dashboard', headerShown: false }}
      />
      <Stack.Screen
        name="reviews"
        options={{ title: 'Ratings & Reviews', headerShown: false }}
      />
    </Stack>
  );
};



