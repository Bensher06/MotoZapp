import React from 'react';
import { Redirect } from 'expo-router';

/**
 * When navigating to "/(mechanic)", immediately show the login screen
 * instead of the auto-generated route list.
 */
export default function MechanicIndex() {
  return <Redirect href="/(mechanic)/login" />;
}


