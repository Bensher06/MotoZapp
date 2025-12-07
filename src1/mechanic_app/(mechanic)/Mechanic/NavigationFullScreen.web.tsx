import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { useRouter } from 'expo-router';

export const NavigationFullScreen: React.FC = () => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fullscreen Map</Text>
      <Text style={styles.text}>
        The fullscreen GPS map is only available on Android and iOS. Open this mechanic app in
        Expo Go or a native build to use turn-by-turn navigation.
      </Text>
      <Button
        label="Close"
        onPress={() => router.back()}
        variant="outline"
        style={{ marginTop: 16 }}
      />
    </View>
  );
};

export default NavigationFullScreen;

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


