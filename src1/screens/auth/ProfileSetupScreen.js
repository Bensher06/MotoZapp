import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
  Platform,
  Alert,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

const PSGC_API = 'https://psgc.gitlab.io/api';

const VEHICLE_BRANDS = ['Honda', 'Yamaha', 'Suzuki', 'Kawasaki', 'Kymco', 'Others'];

export default function ProfileSetupScreen() {
  const navigation = useNavigation();
  const { completeProfile, user, logout } = useAuth();
  const { colors } = useTheme();
  const [submitting, setSubmitting] = useState(false);

  // Name fields
  const [firstName, setFirstName] = useState('');
  const [middleInitial, setMiddleInitial] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // Address fields
  const [regions, setRegions] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedBarangay, setSelectedBarangay] = useState(null);
  const [streetAddress, setStreetAddress] = useState('');
  const [completeAddress, setCompleteAddress] = useState('');

  // Address picker modals
  const [showRegionPicker, setShowRegionPicker] = useState(false);
  const [showProvincePicker, setShowProvincePicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [showBarangayPicker, setShowBarangayPicker] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);

  // Vehicle fields
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [showBrandPicker, setShowBrandPicker] = useState(false);

  // Handle back navigation (Android back button and iOS swipe back)
  const handleBackToLogin = async () => {
    Alert.alert(
      'Go Back to Login?',
      'Your profile setup is not complete. Do you want to go back to login? You can complete your profile later.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Go to Login',
          style: 'destructive',
          onPress: async () => {
            await logout();
            // Navigation will automatically go to Login screen when user is null
          },
        },
      ]
    );
  };

  // Handle Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBackToLogin();
      return true; // Prevent default back behavior
    });

    return () => backHandler.remove();
  }, []);

  // Handle iOS swipe back gesture
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      // Prevent default behavior of leaving the screen
      e.preventDefault();

      // Show confirmation dialog, and if confirmed, dispatch the navigation action
      Alert.alert(
        'Go Back to Login?',
        'Your profile setup is not complete. Do you want to go back to login? You can complete your profile later.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              // Do nothing, stay on screen
            },
          },
          {
            text: 'Go to Login',
            style: 'destructive',
            onPress: async () => {
              await logout();
              // Dispatch the navigation action to actually go back
              navigation.dispatch(e.data.action);
            },
          },
        ]
      );
    });

    return unsubscribe;
  }, [navigation]);

  // Fetch regions on mount
  React.useEffect(() => {
    fetchRegions();
  }, []);

  // Update complete address when selections change
  React.useEffect(() => {
    const parts = [
      streetAddress,
      selectedBarangay?.name,
      selectedCity?.name,
      selectedProvince?.name,
      selectedRegion?.name,
    ].filter(Boolean);

    if (parts.length > 0) {
      setCompleteAddress(parts.join(', '));
    }
  }, [streetAddress, selectedBarangay, selectedCity, selectedProvince, selectedRegion]);

  // PSGC API Functions
  const fetchRegions = async () => {
    setAddressLoading(true);
    try {
      const response = await fetch(`${PSGC_API}/regions/`);
      if (response.ok) {
        const data = await response.json();
        const sorted = data.sort((a, b) => a.name.localeCompare(b.name));
        setRegions(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch regions:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  const fetchProvinces = async (regionCode) => {
    setAddressLoading(true);
    setProvinces([]);
    setCities([]);
    setBarangays([]);
    setSelectedProvince(null);
    setSelectedCity(null);
    setSelectedBarangay(null);

    try {
      const response = await fetch(`${PSGC_API}/regions/${regionCode}/provinces/`);
      if (response.ok) {
        const data = await response.json();
        const sorted = data.sort((a, b) => a.name.localeCompare(b.name));
        setProvinces(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch provinces:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  const fetchCities = async (provinceCode) => {
    setAddressLoading(true);
    setCities([]);
    setBarangays([]);
    setSelectedCity(null);
    setSelectedBarangay(null);

    try {
      const response = await fetch(`${PSGC_API}/provinces/${provinceCode}/cities-municipalities/`);
      if (response.ok) {
        const data = await response.json();
        const sorted = data.sort((a, b) => a.name.localeCompare(b.name));
        setCities(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch cities:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  const fetchBarangays = async (cityCode) => {
    setAddressLoading(true);
    setBarangays([]);
    setSelectedBarangay(null);

    try {
      const response = await fetch(`${PSGC_API}/cities-municipalities/${cityCode}/barangays/`);
      if (response.ok) {
        const data = await response.json();
        const sorted = data.sort((a, b) => a.name.localeCompare(b.name));
        setBarangays(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch barangays:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  const handleSelectRegion = (region) => {
    setSelectedRegion(region);
    setShowRegionPicker(false);
    fetchProvinces(region.code);
  };

  const handleSelectProvince = (province) => {
    setSelectedProvince(province);
    setShowProvincePicker(false);
    fetchCities(province.code);
  };

  const handleSelectCity = (city) => {
    setSelectedCity(city);
    setShowCityPicker(false);
    fetchBarangays(city.code);
  };

  const handleSelectBarangay = (barangay) => {
    setSelectedBarangay(barangay);
    setShowBarangayPicker(false);
  };

  const onSubmit = async () => {
    // Validate required fields
    if (!firstName || !lastName) {
      Alert.alert('Required Fields', 'Please enter your first name and last name.');
      return;
    }

    if (!mobileNumber) {
      Alert.alert('Required Fields', 'Please enter your mobile number.');
      return;
    }

    if (!selectedRegion || !selectedProvince || !selectedCity || !selectedBarangay) {
      Alert.alert('Required Fields', 'Please select your complete address (Region, Province, City, and Barangay).');
      return;
    }

    if (!vehicleBrand) {
      Alert.alert('Required Fields', 'Please select your vehicle brand.');
      return;
    }

    if (!vehicleModel) {
      Alert.alert('Required Fields', 'Please enter your vehicle model.');
      return;
    }

    setSubmitting(true);

    try {
      // Combine first name, middle initial, and last name for full_name (backward compatibility)
      const fullName = [firstName, middleInitial, lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      // Combine vehicle details for vehicle field (backward compatibility)
      const vehicle = vehicleBrand && vehicleModel && vehicleYear
        ? `${vehicleBrand} ${vehicleModel} ${vehicleYear}`
        : vehicleBrand && vehicleModel
        ? `${vehicleBrand} ${vehicleModel}`
        : vehicleBrand || vehicleModel || vehicleYear || '';

      // Ensure we have email from user context
      if (!user?.email) {
        Alert.alert('Error', 'Email not found. Please log in again.');
        setSubmitting(false);
        return;
      }

      await completeProfile({
        email: user.email, // Explicitly pass email
        // Full name (for backward compatibility)
        fullName,
        // Individual name fields
        firstName,
        middleInitial,
        lastName,
        // Contact
        phone: mobileNumber,
        // Address - complete and individual fields
        address: completeAddress || streetAddress,
        region: selectedRegion?.name || null,
        province: selectedProvince?.name || null,
        city: selectedCity?.name || null,
        barangay: selectedBarangay?.name || null,
        street_address: streetAddress || null,
        // Vehicle - complete and individual fields
        vehicle,
        vehicle_brand: vehicleBrand || null,
        vehicle_model: vehicleModel || null,
        vehicle_year: vehicleYear ? parseInt(vehicleYear, 10) : null,
        needsSetup: false,
      });

      // Show success message
      Alert.alert(
        'Success!',
        'Your profile has been saved successfully.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Failed to complete profile:', error);
      
      // Show more specific error message
      let errorMessage = 'Failed to save your profile. Please try again.';
      if (error?.message?.includes('PROFILE_UPDATE_FAILED')) {
        errorMessage = 'Failed to update profile in database. Please check your internet connection and try again.';
      } else if (error?.message?.includes('EMAIL_REQUIRED')) {
        errorMessage = 'Email is required. Please log in again.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const renderPickerModal = (
    visible,
    onClose,
    title,
    data,
    selectedItem,
    onSelect,
    keyExtractor = (item) => item.code,
    getLabel = (item) => item.name
  ) => (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.pickerModalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.pickerModalHeader}>
            <Text style={[styles.pickerModalTitle, { color: colors.textPrimary }]}>
              {title}
            </Text>
            <TouchableOpacity style={styles.pickerModalClose} onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          {addressLoading ? (
            <View style={styles.pickerLoading}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.pickerLoadingText, { color: colors.textSecondary }]}>
                Loading...
              </Text>
            </View>
          ) : data.length === 0 ? (
            <View style={styles.pickerEmpty}>
              <Ionicons name="alert-circle-outline" size={48} color={colors.border} />
              <Text style={[styles.pickerEmptyText, { color: colors.textSecondary }]}>
                No items found
              </Text>
            </View>
          ) : (
            <FlatList
              data={data}
              keyExtractor={keyExtractor}
              renderItem={({ item }) => {
                const isSelected = selectedItem && keyExtractor(selectedItem) === keyExtractor(item);
                return (
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      isSelected && { backgroundColor: colors.surfaceAlt },
                    ]}
                    onPress={() => onSelect(item)}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        { color: colors.textPrimary },
                        isSelected && { fontWeight: '600', color: colors.primary },
                      ]}
                    >
                      {getLabel(item)}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              }}
              style={styles.pickerList}
            />
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
    >
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        Complete your profile
      </Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Tell us about you and your vehicle
      </Text>

      {/* Name Fields */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Name</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="First name"
        placeholderTextColor={colors.textSecondary}
        value={firstName}
        onChangeText={setFirstName}
      />
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="Middle Initial"
        placeholderTextColor={colors.textSecondary}
        value={middleInitial}
        onChangeText={(text) => setMiddleInitial(text.toUpperCase().slice(0, 1))}
        maxLength={1}
        autoCapitalize="characters"
      />
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="Last name"
        placeholderTextColor={colors.textSecondary}
        value={lastName}
        onChangeText={setLastName}
      />

      {/* Mobile Number */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Contact</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="Mobile number"
        placeholderTextColor={colors.textSecondary}
        value={mobileNumber}
        onChangeText={setMobileNumber}
        keyboardType="phone-pad"
      />

      {/* Address Location */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
        Address Location
      </Text>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>Region</Text>
      <TouchableOpacity
        style={[
          styles.dropdown,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
          },
        ]}
        onPress={() => setShowRegionPicker(true)}
      >
        <Text
          style={[
            selectedRegion ? styles.dropdownText : styles.dropdownPlaceholder,
            { color: selectedRegion ? colors.textPrimary : colors.textSecondary },
          ]}
        >
          {selectedRegion?.name || 'Select Region'}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>Province</Text>
      <TouchableOpacity
        style={[
          styles.dropdown,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            opacity: selectedRegion ? 1 : 0.5,
          },
        ]}
        onPress={() => selectedRegion && setShowProvincePicker(true)}
        disabled={!selectedRegion}
      >
        <Text
          style={[
            selectedProvince ? styles.dropdownText : styles.dropdownPlaceholder,
            { color: selectedProvince ? colors.textPrimary : colors.textSecondary },
          ]}
        >
          {selectedProvince?.name || (selectedRegion ? 'Select Province' : 'Select Region first')}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>
        City / Municipality
      </Text>
      <TouchableOpacity
        style={[
          styles.dropdown,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            opacity: selectedProvince ? 1 : 0.5,
          },
        ]}
        onPress={() => selectedProvince && setShowCityPicker(true)}
        disabled={!selectedProvince}
      >
        <Text
          style={[
            selectedCity ? styles.dropdownText : styles.dropdownPlaceholder,
            { color: selectedCity ? colors.textPrimary : colors.textSecondary },
          ]}
        >
          {selectedCity?.name || (selectedProvince ? 'Select City/Municipality' : 'Select Province first')}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>Barangay</Text>
      <TouchableOpacity
        style={[
          styles.dropdown,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            opacity: selectedCity ? 1 : 0.5,
          },
        ]}
        onPress={() => selectedCity && setShowBarangayPicker(true)}
        disabled={!selectedCity}
      >
        <Text
          style={[
            selectedBarangay ? styles.dropdownText : styles.dropdownPlaceholder,
            { color: selectedBarangay ? colors.textPrimary : colors.textSecondary },
          ]}
        >
          {selectedBarangay?.name || (selectedCity ? 'Select Barangay' : 'Select City first')}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>
        Street Address / House No. (Optional)
      </Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="e.g., 123 Rizal Street, Purok 5"
        placeholderTextColor={colors.textSecondary}
        value={streetAddress}
        onChangeText={setStreetAddress}
      />

      {completeAddress && (
        <View style={[styles.addressPreview, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name="location" size={16} color={colors.primary} />
          <Text style={[styles.addressPreviewText, { color: colors.textPrimary }]}>
            {completeAddress}
          </Text>
        </View>
      )}

      {/* Vehicle Details */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Vehicle Details</Text>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>Brand</Text>
      <TouchableOpacity
        style={[
          styles.dropdown,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
          },
        ]}
        onPress={() => setShowBrandPicker(true)}
      >
        <Text
          style={[
            vehicleBrand ? styles.dropdownText : styles.dropdownPlaceholder,
            { color: vehicleBrand ? colors.textPrimary : colors.textSecondary },
          ]}
        >
          {vehicleBrand || 'Select Brand'}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>Model</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="e.g., Click 125i"
        placeholderTextColor={colors.textSecondary}
        value={vehicleModel}
        onChangeText={setVehicleModel}
      />

      <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>Year</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        placeholder="e.g., 2020"
        placeholderTextColor={colors.textSecondary}
        value={vehicleYear}
        onChangeText={setVehicleYear}
        keyboardType="numeric"
        maxLength={4}
      />

      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: colors.primary },
          submitting && styles.buttonDisabled,
        ]}
        onPress={onSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.buttonText}>Save and continue</Text>
        )}
      </TouchableOpacity>

      {/* Address Pickers */}
      {renderPickerModal(
        showRegionPicker,
        () => setShowRegionPicker(false),
        'Select Region',
        regions,
        selectedRegion,
        handleSelectRegion
      )}

      {renderPickerModal(
        showProvincePicker,
        () => setShowProvincePicker(false),
        'Select Province',
        provinces,
        selectedProvince,
        handleSelectProvince
      )}

      {renderPickerModal(
        showCityPicker,
        () => setShowCityPicker(false),
        'Select City / Municipality',
        cities,
        selectedCity,
        handleSelectCity
      )}

      {renderPickerModal(
        showBarangayPicker,
        () => setShowBarangayPicker(false),
        'Select Barangay',
        barangays,
        selectedBarangay,
        handleSelectBarangay
      )}

      {/* Vehicle Brand Picker */}
      {renderPickerModal(
        showBrandPicker,
        () => setShowBrandPicker(false),
        'Select Vehicle Brand',
        VEHICLE_BRANDS,
        vehicleBrand,
        (brand) => {
          setVehicleBrand(brand);
          setShowBrandPicker(false);
        },
        (item) => item,
        (item) => item
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  dropdownLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  dropdownText: {
    fontSize: 15,
    flex: 1,
  },
  dropdownPlaceholder: {
    fontSize: 15,
    flex: 1,
  },
  addressPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  addressPreviewText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '70%',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  pickerModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerList: {
    paddingHorizontal: 20,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pickerItemText: {
    fontSize: 15,
  },
  pickerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  pickerLoadingText: {
    marginTop: 16,
    fontSize: 14,
  },
  pickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  pickerEmptyText: {
    marginTop: 16,
    fontSize: 14,
  },
});
