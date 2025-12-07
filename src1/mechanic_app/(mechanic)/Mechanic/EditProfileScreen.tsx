import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMechanic } from '../context/mechanicContext';
import { Button } from '../components/Button';
import { updateMechanicProfile, uploadImageToStorage } from '../../../utils/supabaseRest';
import * as ImagePicker from 'expo-image-picker';
import { useNotifications } from '../../../contexts/NotificationContext';

export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { mechanic, updateProfile } = useMechanic();
  const { addSuccess, addError } = useNotifications();

  const [name, setName] = useState(mechanic?.name ?? '');
  const [email] = useState(mechanic?.email ?? '');
  const [phone, setPhone] = useState(mechanic?.phone ?? '');
  const [specialty, setSpecialty] = useState(
    mechanic?.skills?.join(', ') ?? '',
  );
  const [experience, setExperience] = useState(
    mechanic?.certifications ?? '',
  );
  const [avatar, setAvatar] = useState<string | undefined>(
    mechanic?.avatarUrl,
  );
  const [avatarLocalUri, setAvatarLocalUri] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setError('Permission to access photos was denied.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      setAvatar(uri);
      setAvatarLocalUri(uri); // Track that this is a new local image to upload
    }
  };

  const onSave = async () => {
    if (!name || !email || !phone || !specialty) {
      setError('Name, email, phone, and specialty are required.');
      return;
    }
    setError('');
    setSaving(true);

    try {
      const skillsArray = specialty
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      let avatarUrl = avatar;

      // Upload image to Supabase Storage if it's a new local image
      if (avatarLocalUri && avatarLocalUri.startsWith('file://')) {
        try {
          avatarUrl = await uploadImageToStorage(avatarLocalUri, 'avatars');
          addSuccess('Profile picture uploaded successfully');
        } catch (uploadError: any) {
          console.warn('Failed to upload profile picture:', uploadError);
          addError('Failed to upload profile picture. Profile saved without image.');
          // Continue saving profile even if image upload fails
        }
      }

      // Update local state first
      await updateProfile({
        name,
        email,
        phone,
        skills: skillsArray,
        certifications: experience,
        avatarUrl: avatarUrl,
      });

      // Update in Supabase directly (this ensures permanent save)
      const dbUpdates: Record<string, any> = {
        full_name: name,
        phone: phone,
        specialty: skillsArray.join(', '),
        experience: experience,
        avatar_url: avatarUrl || null,
      };

      await updateMechanicProfile(email, dbUpdates);

      addSuccess('Profile saved successfully!');
      setSaving(false);
      navigation.goBack();
    } catch (e: any) {
      console.error('Failed to save profile:', e);
      setError(e?.message || 'Failed to save profile. Please try again.');
      addError(e?.message || 'Failed to save profile');
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Edit mechanic profile</Text>
        <Text style={styles.subtitle}>
          Update your contact details, specialty, and experience.
        </Text>

        <View style={styles.avatarRow}>
          <TouchableOpacity
            style={styles.avatar}
            onPress={pickImage}
            activeOpacity={0.8}
          >
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarInitial}>
                {name ? name[0].toUpperCase() : 'M'}
              </Text>
            )}
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Tap image to change photo</Text>
        </View>

        <Text style={styles.label}>Full name</Text>
        <TextInput
          style={styles.input}
          placeholder="Full name"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, styles.inputDisabled]}
          value={email}
          editable={false}
        />

        <Text style={styles.label}>Phone number</Text>
        <TextInput
          style={styles.input}
          placeholder="Phone number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Specialty</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Engine repair, Tire replacement"
          value={specialty}
          onChangeText={setSpecialty}
        />

        <Text style={styles.label}>Experience</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Years of experience, certifications, etc."
          value={experience}
          onChangeText={setExperience}
          multiline
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button
          label={saving ? 'Saving…' : 'Save changes'}
          onPress={onSave}
          loading={saving}
          iconName="save-outline"
          style={{ marginTop: 12 }}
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
    paddingBottom: 32,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    marginRight: 12,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 999,
  },
  avatarInitial: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
  },
  avatarHint: {
    fontSize: 13,
    color: '#6B7280',
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 12,
    fontSize: 14,
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  error: {
    color: '#DC2626',
    fontSize: 13,
    marginBottom: 4,
  },
});


