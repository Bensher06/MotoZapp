import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Header } from '../components/Header';
import { useMechanic } from '../context/mechanicContext';

const PRIMARY_COLOR = '#8B1E3F';

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { authenticateMechanic, loading } = useMechanic();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const onLogin = async () => {
    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }
    setError('');
    try {
    await authenticateMechanic(email, password);
      navigation.replace('MechanicProfile');
    } catch (e: any) {
      if (e?.message === 'MECH_NO_ACCOUNT') {
        setError('No mechanic account found for this email. Please sign up first.');
      } else if (e?.message === 'MECH_INVALID_CREDENTIALS') {
        setError('Mechanic email is incorrect.');
      } else {
        setError('Unable to log in right now. Please try again.');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <Header title="Mechanic Login" subtitle="Sign in to start receiving jobs" />
        <View style={styles.hero}>
          <Text style={styles.appTitle}>On-Call Mechanic</Text>
          <Text style={styles.appSubtitle}>
            Western Mindanao State University • Mechanics Interface
          </Text>
        </View>
        <Input
          label="Email"
          placeholder="Email"
          iconName="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label="Password"
          placeholder="Password"
          iconName="lock-closed-outline"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          label="Login"
          onPress={onLogin}
          loading={loading}
          iconName="log-in-outline"
          style={{ marginTop: 8 }}
        />
        <View style={styles.footer}>
          <Text style={styles.footerText}>New mechanic?</Text>
          <Text
            style={styles.footerLink}
            onPress={() => navigation.navigate('MechanicSignup')}>
            Create an account
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
  },
  hero: {
    marginVertical: 24,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  appSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#6B7280',
  },
  error: {
    marginTop: 4,
    color: '#DC2626',
    fontSize: 13,
  },
  footer: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#6B7280',
    marginRight: 4,
  },
  footerLink: {
    fontSize: 13,
    color: PRIMARY_COLOR,
    fontWeight: '600',
  },
});


