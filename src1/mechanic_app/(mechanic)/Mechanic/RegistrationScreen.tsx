import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Header } from '../components/Header';
import { useMechanic } from '../context/mechanicContext';

const PRIMARY_COLOR = '#8B1E3F';

export const RegistrationScreen: React.FC = () => {
  const router = useRouter();
  const { updateProfile, mechanic } = useMechanic();

  const [name, setName] = useState(mechanic?.name ?? '');
  const [email, setEmail] = useState(mechanic?.email ?? '');
  const [phone, setPhone] = useState(mechanic?.phone ?? '');
  const [skills, setSkills] = useState(mechanic?.skills.join(', ') ?? '');
  const [certifications, setCertifications] = useState(
    mechanic?.certifications ?? '',
  );
  const [availability, setAvailability] = useState(
    mechanic?.availability ?? true,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = 'Name is required';
    if (!email) nextErrors.email = 'Email is required';
    if (!phone) nextErrors.phone = 'Phone number is required';
    if (!skills) nextErrors.skills = 'At least one skill is required';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    await updateProfile({
      name,
      email,
      phone,
      skills: skills.split(',').map((s) => s.trim()),
      certifications,
      availability,
    });
    setLoading(false);
    router.replace('/(mechanic)/profile');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <Header
          title="Mechanic Registration"
          subtitle="Provide your details so riders can find you"
          showBack
        />
        <Input
          label="Full Name"
          value={name}
          onChangeText={setName}
          error={errors.name}
          iconName="person-outline"
        />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
          iconName="mail-outline"
        />
        <Input
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          error={errors.phone}
          iconName="call-outline"
        />
        <Input
          label="Skills"
          value={skills}
          onChangeText={setSkills}
          placeholder="Engine repair, Tire replacement, Battery boost"
          error={errors.skills}
          iconName="construct-outline"
        />
        <Input
          label="Certifications"
          value={certifications}
          onChangeText={setCertifications}
          placeholder="TESDA Certified..."
          iconName="ribbon-outline"
        />
        <View style={styles.availabilityRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.availabilityLabel}>Availability</Text>
            <Text style={styles.availabilitySub}>
              Toggle when you are ready to receive on-call jobs
            </Text>
          </View>
          <Switch
            value={availability}
            onValueChange={setAvailability}
            thumbColor={availability ? PRIMARY_COLOR : '#E5E7EB'}
            trackColor={{ false: '#D1D5DB', true: '#BFDBFE' }}
          />
        </View>
        <Button
          label="Save and Continue"
          onPress={onRegister}
          loading={loading}
          iconName="checkmark-circle-outline"
          style={{ marginTop: 8 }}
        />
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
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    marginBottom: 16,
  },
  availabilityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  availabilitySub: {
    marginTop: 2,
    fontSize: 12,
    color: '#6B7280',
  },
});


