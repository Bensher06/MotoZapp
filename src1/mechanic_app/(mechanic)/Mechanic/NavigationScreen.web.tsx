import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { useRouter } from 'expo-router';

export const NavigationScreen: React.FC = () => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Navigation</Text>
      <Text style={styles.text}>
        Map navigation is available on Android and iOS devices. Open this mechanic app in Expo Go
        or a native build to see the GPS map and route.
      </Text>
      <Button
        label="Back to Job Tracking"
        onPress={() => router.replace('/(mechanic)/job-tracking')}
        variant="outline"
        style={{ marginTop: 16 }}
      />
    </View>
  );
};

export default NavigationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  text: {
    fontSize: 14,
    color: '#4B5563',
  },
});


