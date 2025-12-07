import React from 'react';
import { DarkTheme as NavDarkTheme, DefaultTheme as NavLightTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { NotificationToaster } from '../components/NotificationToaster';

import LoginScreen from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import ProfileSetupScreen from '../screens/auth/ProfileSetupScreen';
import HomeScreen from '../screens/HomeScreen';
import MarketplaceScreen from '../screens/MarketplaceScreen';
import MechanicFinderScreen from '../screens/MechanicFinderScreen';
import ServiceBookingScreen from '../screens/ServiceBookingScreen';
import DashboardScreen from '../screens/DashboardScreen';
import CartScreen from '../screens/CartScreen';
import MechanicLoginScreen from '../screens/MechanicLoginScreen';
import MechanicSignupScreen from '../screens/MechanicSignupScreen';
import MechanicVerificationScreen from '../screens/MechanicVerificationScreen';
import MechanicProfileScreen from '../screens/MechanicProfileScreen';
import MechanicRequestsScreen from '../screens/MechanicRequestsScreen';
import MechanicEarningsScreen from '../screens/MechanicEarningsScreen';
import MechanicReviewsScreen from '../screens/MechanicReviewsScreen';
import MechanicEditProfileScreen from '../screens/MechanicEditProfileScreen';
import MechanicPublicProfileScreen from '../screens/MechanicPublicProfileScreen';
import BookingTrackingScreen from '../screens/BookingTrackingScreen';
import ShopDetailScreen from '../screens/ShopDetailScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import StoreOwnerLoginScreen from '../screens/StoreOwnerLoginScreen';
import StoreOwnerDashboardScreen from '../screens/StoreOwnerDashboardScreen';

import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.surfaceAlt,
          borderTopColor: colors.border,
        },
        tabBarIcon: ({ color, size }) => {
          let iconName = 'home';
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Marketplace') iconName = 'cart';
          else if (route.name === 'Mechanics') iconName = 'construct';
          else if (route.name === 'Bookings') iconName = 'calendar';
          else if (route.name === 'Dashboard') iconName = 'speedometer';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Marketplace" component={MarketplaceScreen} />
      <Tab.Screen name="Mechanics" component={MechanicFinderScreen} />
      <Tab.Screen name="Bookings" component={ServiceBookingScreen} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const { mode, colors } = useTheme();

  const navTheme = mode === 'dark' ? NavDarkTheme : NavLightTheme;
  const mergedTheme = {
    ...navTheme,
    colors: {
      ...navTheme.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      primary: colors.primary,
    },
  };

  // Show loading screen while checking auth state
  if (loading) {
    return null; // Or you can return a loading screen component
  }

  // Determine initial route based on user state
  let initialRouteName = 'Login'; // Default to Login (landing page)
  if (user) {
    if (user.needsSetup) {
      initialRouteName = 'ProfileSetup';
    } else {
      initialRouteName = 'Main';
    }
  }

  return (
    <NavigationContainer theme={mergedTheme}>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={initialRouteName}
      >
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
            <Stack.Screen name="MechanicLogin" component={MechanicLoginScreen} />
            <Stack.Screen name="MechanicSignup" component={MechanicSignupScreen} />
            <Stack.Screen name="MechanicVerification" component={MechanicVerificationScreen} />
            <Stack.Screen name="MechanicProfile" component={MechanicProfileScreen} />
            <Stack.Screen name="MechanicEditProfile" component={MechanicEditProfileScreen} />
            <Stack.Screen name="MechanicPublicProfile" component={MechanicPublicProfileScreen} />
            <Stack.Screen name="MechanicRequests" component={MechanicRequestsScreen} />
            <Stack.Screen name="MechanicEarnings" component={MechanicEarningsScreen} />
            <Stack.Screen name="MechanicReviews" component={MechanicReviewsScreen} />
            <Stack.Screen name="StoreOwnerLogin" component={StoreOwnerLoginScreen} />
            <Stack.Screen name="StoreOwnerDashboard" component={StoreOwnerDashboardScreen} />
          </>
        ) : user.needsSetup ? (
          <Stack.Screen
            name="ProfileSetup"
            component={ProfileSetupScreen}
            options={{
              gestureEnabled: true, // Enable swipe back on iOS
              headerShown: false,
              animationTypeForReplace: 'pop',
            }}
          />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="Cart" component={CartScreen} />
            <Stack.Screen
              name="MechanicPublicProfile"
              component={MechanicPublicProfileScreen}
            />
            <Stack.Screen
              name="BookingTracking"
              component={BookingTrackingScreen}
            />
            <Stack.Screen
              name="ShopDetail"
              component={ShopDetailScreen}
            />
            <Stack.Screen
              name="ProductDetail"
              component={ProductDetailScreen}
            />
          </>
        )}
      </Stack.Navigator>
      <NotificationToaster />
    </NavigationContainer>
  );
}


