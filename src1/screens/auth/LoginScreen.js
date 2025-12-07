import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigation = useNavigation();
  const { colors } = useTheme();

  const onSubmit = async () => {
    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }
    setError('');
    try {
      await login({ email, password });
    } catch (e) {
      if (e?.message === 'NO_ACCOUNT') {
        setError('No account found for this email. Please sign up first.');
      } else if (e?.message === 'INVALID_CREDENTIALS') {
        setError('Email or password is incorrect.');
      } else {
        setError('Unable to log in right now. Please try again.');
      }
    }
  };

  const placeholderColor = `${colors.textSecondary}80`; // ~50% opacity

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>MotoZapp</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Sign in to continue
      </Text>
      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
          placeholder="Email"
          placeholderTextColor={placeholderColor}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>
      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
          placeholder="Password"
          placeholderTextColor={placeholderColor}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity
        style={[styles.button, { backgroundColor: colors.primary }]}
        onPress={onSubmit}
      >
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
        <Text style={[styles.link, { color: colors.primary }]}>
          Don't have an account? Sign up
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('MechanicLogin')}>
        <Text style={[styles.anchor, { color: colors.textSecondary }]}>
          Continue as a mechanic
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    backgroundColor: '#0f172a',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#e5e7eb',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#020617',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: 'white',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    marginBottom: 4,
  },
  button: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  link: {
    color: '#60a5fa',
    textAlign: 'center',
    marginTop: 16,
  },
  error: {
    color: '#ef4444',
    marginTop: 4,
    fontSize: 13,
    textAlign: 'left',
  },
  anchor: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});


