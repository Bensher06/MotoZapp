import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useBookings } from '../contexts/BookingContext';
import { useNotifications } from '../contexts/NotificationContext';
import { mechanics, topShops } from '../utils/mockData';
import { useTheme } from '../contexts/ThemeContext';
import * as Location from 'expo-location';

const SERVICE_TYPES = ['On-call repair', 'Shop visit', 'Diagnostics'];

export default function ServiceBookingScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const initialMechanicId = route.params?.mechanicId;

  const { createBooking } = useBookings();
  const { addSuccess } = useNotifications();
  const { colors } = useTheme();
  const topPad =
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 12;

  const [selectedService, setSelectedService] = useState(SERVICE_TYPES[0]);
  const [selectedMechanic, setSelectedMechanic] = useState(
    mechanics.find((m) => m.id === initialMechanicId) || null,
  );
  const [selectedShop, setSelectedShop] = useState(topShops[0] || null);
  const [schedule, setSchedule] = useState('Today, ASAP');
  const [notes, setNotes] = useState('');
  const [locationDescription, setLocationDescription] = useState(
    'Near my current GPS location',
  );
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (isCreating) return;
    
    setIsCreating(true);
    let customerLocation = null;
    
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        customerLocation = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        };
      }
    } catch (e) {
      console.warn('Failed to get customer location for booking', e);
    }

    try {
      const booking = await createBooking({
        mechanic: null, // mechanic will be assigned when someone accepts
        shop: selectedShop,
        type: selectedService,
        schedule,
        notes,
        locationDescription,
        customerLocation,
      });
      
      addSuccess('Booking created! Waiting for a mechanic to accept.');
      
      // Navigate to the tracking screen with the new booking ID
      navigation.navigate('BookingTracking', { bookingId: booking.id });
    } catch (error) {
      console.warn('Failed to create booking', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <Text
        style={[styles.title, { color: colors.textPrimary, paddingTop: topPad }]}
      >
        Book a Service
      </Text>
      
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        Fill in the details below and a nearby mechanic will be notified
      </Text>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {/* Service Type */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Ionicons name="construct-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Service type
            </Text>
          </View>
          <View style={styles.row}>
            {SERVICE_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  selectedService === type && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setSelectedService(type)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textMuted },
                    selectedService === type && { color: 'white' },
                  ]}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Preferred Mechanic */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Preferred mechanic (optional)
            </Text>
          </View>
          <View style={styles.row}>
            <TouchableOpacity
              style={[
                styles.chip,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                !selectedMechanic && {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setSelectedMechanic(null)}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: colors.textMuted },
                  !selectedMechanic && { color: 'white' },
                ]}
              >
                Any
              </Text>
            </TouchableOpacity>
            {mechanics.slice(0, 3).map((m) => (
              <TouchableOpacity
                key={m.id}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  selectedMechanic?.id === m.id && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setSelectedMechanic(m)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textMuted },
                    selectedMechanic?.id === m.id && { color: 'white' },
                  ]}
                >
                  {m.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Shop */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Ionicons name="storefront-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Shop
            </Text>
          </View>
          <View style={styles.row}>
            {topShops.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  selectedShop?.id === s.id && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setSelectedShop(s)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textMuted },
                    selectedShop?.id === s.id && { color: 'white' },
                  ]}
                >
                  {s.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Schedule */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Schedule
            </Text>
          </View>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
            value={schedule}
            onChangeText={setSchedule}
            placeholderTextColor="#6b7280"
          />
        </View>

        {/* Location */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Your location
            </Text>
          </View>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
            value={locationDescription}
            onChangeText={setLocationDescription}
            placeholder="Street, landmark, or pin location"
            placeholderTextColor="#6b7280"
          />
        </View>

        {/* Notes */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Ionicons name="document-text-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Describe your issue
            </Text>
          </View>
          <TextInput
            style={[
              styles.input,
              styles.notes,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g., Oil leak, flat tire, engine won't start..."
            multiline
            placeholderTextColor="#6b7280"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.primaryButton,
            { backgroundColor: '#22c55e' },
            isCreating && styles.primaryButtonDisabled,
          ]}
          onPress={handleCreate}
          disabled={isCreating}
        >
          {isCreating ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#022c22" />
              <Text style={[styles.primaryText, { marginLeft: 8 }]}>Creating booking...</Text>
            </View>
          ) : (
            <View style={styles.buttonContent}>
              <Ionicons name="checkmark-circle" size={20} color="#022c22" />
              <Text style={styles.primaryText}>Confirm Booking</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View style={[styles.infoSection, { backgroundColor: 'rgba(59, 130, 246, 0.1)', borderColor: 'rgba(59, 130, 246, 0.2)' }]}>
        <Ionicons name="information-circle" size={20} color="#3b82f6" />
        <Text style={[styles.infoText, { color: '#3b82f6' }]}>
          After confirming, you'll be taken to a tracking page where you can see when a mechanic accepts your request.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#0f172a',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 16,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    color: '#e5e7eb',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  chipText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#020617',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: 'white',
    fontSize: 14,
  },
  notes: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  primaryButton: {
    marginTop: 8,
    backgroundColor: '#22c55e',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    backgroundColor: '#166534',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryText: {
    color: '#022c22',
    fontWeight: '700',
    fontSize: 16,
  },
  infoSection: {
    marginTop: 16,
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
});
