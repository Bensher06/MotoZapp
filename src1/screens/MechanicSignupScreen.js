import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMechanic } from '../mechanic_app/(mechanic)/context/mechanicContext';
import { insertMechanicProfile } from '../utils/supabaseRest';

export default function MechanicSignupScreen() {
  const navigation = useNavigation();
  const { updateProfile } = useMechanic();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [skills, setSkills] = useState('');
  const [certifications, setCertifications] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!name || !email || !phone || !skills || !password || !confirmPassword) {
      setError(
        'Name, email, phone, skills, password, and confirm password are required.',
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    const skillsArray = skills
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    await updateProfile({
      name,
      email,
      phone,
      skills: skillsArray,
      certifications,
      availability: true,
    });

    // Save mechanic profile to Supabase so login can validate it
    try {
      await insertMechanicProfile({
        email,
        full_name: name,
        phone,
        specialty: skills,
        experience: certifications,
        availability: true,
        password,
        verification_status: 'not_started',
        needs_setup: true,
      });
    } catch (error) {
      console.warn('Failed to save mechanic profile to Supabase', error);
    }
    setLoading(false);
    // Navigate to verification page after signup
    navigation.replace('MechanicVerification');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}>
      <Text style={styles.badge}>Mechanic portal</Text>
      <Text style={styles.title}>Sign up as a mechanic</Text>
      <Text style={styles.subtitle}>
        Create your mechanic profile so riders can find and book you.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Full name"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Specialty"
        value={skills}
        onChangeText={setSkills}
      />
      <TextInput
        style={[styles.input, { minHeight: 60 }]}
        placeholder="Experience"
        value={certifications}
        onChangeText={setCertifications}
        multiline
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={styles.button}
        onPress={onSubmit}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Saving…' : 'Create mechanic profile'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.link}>Back to mechanic login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 48,
    backgroundColor: '#FFFFFF',
    flexGrow: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#111827',
    color: '#E5E7EB',
    fontSize: 12,
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#8B1E3F',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  error: {
    color: '#DC2626',
    fontSize: 13,
    marginBottom: 4,
  },
  link: {
    color: '#1D4ED8',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 13,
  },
});


