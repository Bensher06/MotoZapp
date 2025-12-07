import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useNotifications } from '../contexts/NotificationContext';

export function NotificationToaster() {
  const { messages } = useNotifications();
  const navigation = useNavigation();

  if (!messages || messages.length === 0) return null;

  const latest = messages[messages.length - 1];

  const onPress = () => {
    if (latest?.payload?.type === 'bookingAccepted') {
      const mechanic = latest.payload.mechanic;
      if (mechanic) {
        navigation.navigate('MechanicPublicProfile', { mechanic });
      }
    }
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.toast,
          latest.type === 'error' && styles.toastError,
          latest.type === 'info' && styles.toastInfo,
        ]}
        onPress={onPress}
      >
        <Text style={styles.text}>{latest.text}</Text>
        {latest?.payload?.type === 'bookingAccepted' && (
          <Text style={styles.link}>Tap to view mechanic profile</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 24,
    alignItems: 'center',
  },
  toast: {
    maxWidth: '90%',
    backgroundColor: '#16A34A',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  toastError: {
    backgroundColor: '#DC2626',
  },
  toastInfo: {
    backgroundColor: '#1D4ED8',
  },
  text: {
    color: '#F9FAFB',
    fontSize: 13,
    fontWeight: '500',
  },
  link: {
    marginTop: 2,
    color: '#E0F2FE',
    fontSize: 11,
  },
});


