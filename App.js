import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import AppNavigator from './src1/navigation/AppNavigator';
import { AuthProvider } from './src1/contexts/AuthContext';
import { CartProvider } from './src1/contexts/CartContext';
import { NotificationProvider } from './src1/contexts/NotificationContext';
import { BookingProvider } from './src1/contexts/BookingContext';
import { ThemeProvider, useTheme } from './src1/contexts/ThemeContext';
import { MechanicProvider } from './src1/mechanic_app/(mechanic)/context/mechanicContext';

function AppInner() {
  const { mode, colors } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <NotificationProvider>
        <MechanicProvider>
          <AuthProvider>
            <CartProvider>
              <BookingProvider>
                <AppNavigator />
              </BookingProvider>
            </CartProvider>
          </AuthProvider>
        </MechanicProvider>
      </NotificationProvider>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
