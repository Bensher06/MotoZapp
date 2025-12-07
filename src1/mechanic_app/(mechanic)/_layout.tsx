import React from 'react';
import { Stack } from 'expo-router';

export default function MechanicLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="requests" />
      <Stack.Screen name="request-details" />
      <Stack.Screen name="job-tracking" />
      <Stack.Screen name="navigation" />
      <Stack.Screen name="navigation-full" />
      <Stack.Screen name="earnings" />
      <Stack.Screen name="reviews" />
    </Stack>
  );
}

