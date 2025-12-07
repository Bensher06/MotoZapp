import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  Platform,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useMechanic } from '../mechanic_app/(mechanic)/context/mechanicContext';
import {
  updateMechanicProfile,
  uploadImageToStorage,
} from '../utils/supabaseRest';

const PRIMARY_COLOR = '#8B1E3F';
const ACCENT_COLOR = '#D4AF37';
const BG_COLOR = '#FAFAFA';
const CARD_BG = '#FFFFFF';
const TEXT_PRIMARY = '#1F2937';
const TEXT_SECONDARY = '#6B7280';
const BORDER_COLOR = '#E5E7EB';
const SUCCESS_COLOR = '#10B981';
const WARNING_COLOR = '#F59E0B';

export default function MechanicVerificationScreen() {
  const navigation = useNavigation();
  const { mechanic, updateProfile } = useMechanic();

  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  // Step 1: Basic Identity Information
  const [fullName, setFullName] = useState(mechanic?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(mechanic?.phone || '');
  const [email, setEmail] = useState(mechanic?.email || '');
  const [completeAddress, setCompleteAddress] = useState('');
  const [addressCoordinates, setAddressCoordinates] = useState(null);
  const [birthday, setBirthday] = useState('');

  // Format birthday input as MM/DD/YYYY
  const formatBirthday = (text) => {
    // Remove all non-numeric characters
    const numbers = text.replace(/\D/g, '');
    
    // Limit to 8 digits (MMDDYYYY)
    const limited = numbers.slice(0, 8);
    
    // Format with slashes
    let formatted = '';
    if (limited.length > 0) {
      const month = limited.slice(0, 2);
      // Validate month (01-12)
      if (month.length === 2) {
        const monthNum = parseInt(month, 10);
        if (monthNum > 12) {
          // If month > 12, cap it at 12
          formatted = '12';
        } else if (monthNum === 0) {
          formatted = '01';
        } else {
          formatted = month;
        }
      } else {
        formatted = month;
      }
      
      if (limited.length > 2) {
        const day = limited.slice(2, 4);
        // Validate day (01-31)
        if (day.length === 2) {
          const dayNum = parseInt(day, 10);
          if (dayNum > 31) {
            // If day > 31, cap it at 31
            formatted += '/31';
          } else if (dayNum === 0) {
            formatted += '/01';
          } else {
            formatted += '/' + day;
          }
        } else {
          formatted += '/' + day;
        }
      }
      
      if (limited.length > 4) {
        formatted += '/' + limited.slice(4, 8); // /YYYY
      }
    }
    
    return formatted;
  };

  const handleBirthdayChange = (text) => {
    const formatted = formatBirthday(text);
    setBirthday(formatted);
  };
  const [governmentIdType, setGovernmentIdType] = useState('');
  const [governmentIdImage, setGovernmentIdImage] = useState(null);
  const [driversLicenseImage, setDriversLicenseImage] = useState(null);
  const [nationalIdImage, setNationalIdImage] = useState(null);

  // Address Dropdown State
  const [regions, setRegions] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedBarangay, setSelectedBarangay] = useState(null);
  
  const [showRegionPicker, setShowRegionPicker] = useState(false);
  const [showProvincePicker, setShowProvincePicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [showBarangayPicker, setShowBarangayPicker] = useState(false);
  
  const [addressLoading, setAddressLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [streetAddress, setStreetAddress] = useState('');

  // Step 2: Skills & Experience
  const [primarySkill, setPrimarySkill] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [previousWorkplaces, setPreviousWorkplaces] = useState('');
  const [trainingCertificates, setTrainingCertificates] = useState('');
  const [certificateImage, setCertificateImage] = useState(null);

  // Step 3: Photo Verification
  const [selfieWithId, setSelfieWithId] = useState(null);
  const [profilePicture, setProfilePicture] = useState(null);

  // Step 4: Business/Shop Information
  const [worksInShop, setWorksInShop] = useState(null);
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopContactNumber, setShopContactNumber] = useState('');
  const [shopPhoto, setShopPhoto] = useState(null);

  // ============ Philippine Address API (PSGC) ============
  
  // PSGC API Base URL
  const PSGC_API = 'https://psgc.gitlab.io/api';

  // Fetch all regions on component mount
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

  // Fetch Regions
  const fetchRegions = async () => {
    setAddressLoading(true);
    try {
      const response = await fetch(`${PSGC_API}/regions/`);
      if (response.ok) {
        const data = await response.json();
        // Sort regions by name
        const sorted = data.sort((a, b) => a.name.localeCompare(b.name));
        setRegions(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch regions:', error);
      Alert.alert('Error', 'Failed to load regions. Please check your internet connection.');
    } finally {
      setAddressLoading(false);
    }
  };

  // Fetch Provinces by Region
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

  // Fetch Cities/Municipalities by Province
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

  // Fetch Barangays by City/Municipality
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

  // Handle Region Selection
  const handleSelectRegion = (region) => {
    setSelectedRegion(region);
    setShowRegionPicker(false);
    fetchProvinces(region.code);
  };

  // Handle Province Selection
  const handleSelectProvince = (province) => {
    setSelectedProvince(province);
    setShowProvincePicker(false);
    fetchCities(province.code);
  };

  // Handle City Selection
  const handleSelectCity = (city) => {
    setSelectedCity(city);
    setShowCityPicker(false);
    fetchBarangays(city.code);
  };

  // Handle Barangay Selection
  const handleSelectBarangay = (barangay) => {
    setSelectedBarangay(barangay);
    setShowBarangayPicker(false);
  };

  // Get current location
  const getCurrentLocation = async () => {
    setGettingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please enable location permissions to use this feature.');
        setGettingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;
      setAddressCoordinates({ latitude, longitude });
      
      Alert.alert(
        'Location Captured',
        'Your GPS coordinates have been saved. Please select your address from the dropdowns below.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Location error:', error);
      Alert.alert('Error', 'Failed to get your location. Please try again.');
    } finally {
      setGettingLocation(false);
    }
  };

  // ============ Image Picker Functions ============

  const pickImage = async (setImage, aspect = [1, 1]) => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your photo library.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: aspect,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImage(result.assets[0].uri);
    }
  };

  const takePhoto = async (setImage) => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your camera.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImage(result.assets[0].uri);
    }
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        if (!fullName || !phoneNumber || !email || !completeAddress || !birthday) {
          Alert.alert('Required Fields', 'Please fill in all required identity information.');
          return false;
        }
        if (!governmentIdImage) {
          Alert.alert('Required', 'Please upload your Government-issued ID.');
          return false;
        }
        return true;
      case 2:
        if (!primarySkill || !yearsOfExperience) {
          Alert.alert('Required Fields', 'Please fill in your primary skill and years of experience.');
          return false;
        }
        return true;
      case 3:
        if (!selfieWithId || !profilePicture) {
          Alert.alert('Required Photos', 'Please upload both your selfie with ID and profile picture.');
          return false;
        }
        return true;
      case 4:
        if (worksInShop === null) {
          Alert.alert('Required', 'Please indicate if you work in a motor shop.');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setLoading(true);
    try {
      // Upload images to Supabase Storage
      let profilePictureUrl = null;
      let governmentIdUrl = null;
      let selfieWithIdUrl = null;

      if (profilePicture) {
        try {
          profilePictureUrl = await uploadImageToStorage(profilePicture, 'mechanic-verification');
        } catch (e) {
          console.warn('Failed to upload profile picture', e);
        }
      }

      if (governmentIdImage) {
        try {
          governmentIdUrl = await uploadImageToStorage(governmentIdImage, 'mechanic-verification');
        } catch (e) {
          console.warn('Failed to upload government ID', e);
        }
      }

      if (selfieWithId) {
        try {
          selfieWithIdUrl = await uploadImageToStorage(selfieWithId, 'mechanic-verification');
        } catch (e) {
          console.warn('Failed to upload selfie', e);
        }
      }

      // Build verification data
      const verificationData = {
        // Basic Identity
        full_name: fullName,
        phone: phoneNumber,
        address: completeAddress,
        street_address: streetAddress,
        region: selectedRegion?.name || null,
        region_code: selectedRegion?.code || null,
        province: selectedProvince?.name || null,
        province_code: selectedProvince?.code || null,
        city: selectedCity?.name || null,
        city_code: selectedCity?.code || null,
        barangay: selectedBarangay?.name || null,
        barangay_code: selectedBarangay?.code || null,
        latitude: addressCoordinates?.latitude || null,
        longitude: addressCoordinates?.longitude || null,
        birthday: birthday,
        government_id_type: governmentIdType,
        government_id_url: governmentIdUrl,
        has_drivers_license: !!driversLicenseImage,
        has_national_id: !!nationalIdImage,

        // Skills & Experience
        specialty: primarySkill,
        experience: `${yearsOfExperience} years`,
        previous_workplaces: previousWorkplaces,
        training_certificates: trainingCertificates,

        // Photo Verification
        avatar_url: profilePictureUrl,
        selfie_with_id_url: selfieWithIdUrl,

        // Business Info
        works_in_shop: worksInShop,
        shop_name: worksInShop ? shopName : null,
        shop_address: worksInShop ? shopAddress : null,
        shop_contact: worksInShop ? shopContactNumber : null,

        // Verification Status
        verification_status: 'pending',
        verification_submitted_at: new Date().toISOString(),
        needs_setup: false,
      };

      // Update profile in Supabase
      if (email) {
        await updateMechanicProfile(email, verificationData);
      }

      // Update local context
      await updateProfile({
        name: fullName,
        phone: phoneNumber,
        avatarUrl: profilePictureUrl,
        skills: [primarySkill],
        certifications: trainingCertificates,
      });

      Alert.alert(
        'Verification Submitted! 🎉',
        'Your verification documents have been submitted successfully. Our team will review your application within 24-48 hours. You will be notified once approved.',
        [
          {
            text: 'Continue',
            onPress: () => navigation.replace('MechanicProfile'),
          },
        ]
      );
    } catch (error) {
      console.error('Verification submission failed:', error);
      Alert.alert('Error', 'Failed to submit verification. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressBar}>
        {[1, 2, 3, 4].map((step) => (
          <React.Fragment key={step}>
            <View
              style={[
                styles.progressDot,
                currentStep >= step && styles.progressDotActive,
                currentStep === step && styles.progressDotCurrent,
              ]}
            >
              {currentStep > step ? (
                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.progressDotText,
                    currentStep >= step && styles.progressDotTextActive,
                  ]}
                >
                  {step}
                </Text>
              )}
            </View>
            {step < 4 && (
              <View
                style={[
                  styles.progressLine,
                  currentStep > step && styles.progressLineActive,
                ]}
              />
            )}
          </React.Fragment>
        ))}
      </View>
      <View style={styles.progressLabels}>
        <Text style={styles.progressLabel}>Identity</Text>
        <Text style={styles.progressLabel}>Skills</Text>
        <Text style={styles.progressLabel}>Photos</Text>
        <Text style={styles.progressLabel}>Business</Text>
      </View>
    </View>
  );

  const renderImageUploader = (label, image, setImage, required = false, aspect = [1, 1]) => (
    <View style={styles.uploaderContainer}>
      <View style={styles.uploaderHeader}>
        <Text style={styles.uploaderLabel}>
          {label} {required && <Text style={styles.required}>*</Text>}
        </Text>
        {image && <Ionicons name="checkmark-circle" size={20} color={SUCCESS_COLOR} />}
      </View>
      {image ? (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: image }} style={styles.imagePreview} />
          <TouchableOpacity
            style={styles.removeImageBtn}
            onPress={() => setImage(null)}
          >
            <Ionicons name="close-circle" size={28} color={PRIMARY_COLOR} />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.uploadButtons}>
          <TouchableOpacity
            style={styles.uploadBtn}
            onPress={() => pickImage(setImage, aspect)}
          >
            <Ionicons name="images-outline" size={24} color={PRIMARY_COLOR} />
            <Text style={styles.uploadBtnText}>Gallery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.uploadBtn}
            onPress={() => takePhoto(setImage)}
          >
            <Ionicons name="camera-outline" size={24} color={PRIMARY_COLOR} />
            <Text style={styles.uploadBtnText}>Camera</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <View style={styles.sectionHeader}>
        <Ionicons name="person-circle-outline" size={28} color={PRIMARY_COLOR} />
        <Text style={styles.sectionTitle}>Basic Identity Information</Text>
      </View>
      <Text style={styles.sectionSubtitle}>
        Please provide accurate information for verification
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Full Name <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          placeholderTextColor={TEXT_SECONDARY}
          value={fullName}
          onChangeText={setFullName}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Phone Number <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={styles.input}
          placeholder="09XX XXX XXXX"
          placeholderTextColor={TEXT_SECONDARY}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Email Address <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={[styles.input, styles.inputDisabled]}
          value={email}
          editable={false}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Complete Address <Text style={styles.required}>*</Text>
        </Text>

        {/* GPS Location Button */}
        <TouchableOpacity
          style={styles.gpsLocationBtn}
          onPress={getCurrentLocation}
          disabled={gettingLocation}
        >
          {gettingLocation ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="navigate" size={18} color="#FFFFFF" />
          )}
          <Text style={styles.gpsLocationBtnText}>
            {gettingLocation ? 'Getting GPS...' : '📍 Capture My GPS Location'}
          </Text>
        </TouchableOpacity>

        {/* Show coordinates if available */}
        {addressCoordinates && (
          <View style={styles.coordinatesContainer}>
            <Ionicons name="checkmark-circle" size={16} color={SUCCESS_COLOR} />
            <Text style={styles.coordinatesText}>
              GPS Captured: {addressCoordinates.latitude.toFixed(6)}, {addressCoordinates.longitude.toFixed(6)}
            </Text>
          </View>
        )}

        {/* Region Dropdown */}
        <Text style={styles.dropdownLabel}>Region</Text>
        <TouchableOpacity
          style={styles.dropdown}
          onPress={() => setShowRegionPicker(true)}
        >
          <Text style={selectedRegion ? styles.dropdownText : styles.dropdownPlaceholder}>
            {selectedRegion?.name || 'Select Region'}
          </Text>
          <Ionicons name="chevron-down" size={20} color={TEXT_SECONDARY} />
        </TouchableOpacity>

        {/* Province Dropdown */}
        <Text style={styles.dropdownLabel}>Province</Text>
        <TouchableOpacity
          style={[styles.dropdown, !selectedRegion && styles.dropdownDisabled]}
          onPress={() => selectedRegion && setShowProvincePicker(true)}
          disabled={!selectedRegion}
        >
          <Text style={selectedProvince ? styles.dropdownText : styles.dropdownPlaceholder}>
            {selectedProvince?.name || (selectedRegion ? 'Select Province' : 'Select Region first')}
          </Text>
          <Ionicons name="chevron-down" size={20} color={TEXT_SECONDARY} />
        </TouchableOpacity>

        {/* City/Municipality Dropdown */}
        <Text style={styles.dropdownLabel}>City / Municipality</Text>
        <TouchableOpacity
          style={[styles.dropdown, !selectedProvince && styles.dropdownDisabled]}
          onPress={() => selectedProvince && setShowCityPicker(true)}
          disabled={!selectedProvince}
        >
          <Text style={selectedCity ? styles.dropdownText : styles.dropdownPlaceholder}>
            {selectedCity?.name || (selectedProvince ? 'Select City/Municipality' : 'Select Province first')}
          </Text>
          <Ionicons name="chevron-down" size={20} color={TEXT_SECONDARY} />
        </TouchableOpacity>

        {/* Barangay Dropdown */}
        <Text style={styles.dropdownLabel}>Barangay</Text>
        <TouchableOpacity
          style={[styles.dropdown, !selectedCity && styles.dropdownDisabled]}
          onPress={() => selectedCity && setShowBarangayPicker(true)}
          disabled={!selectedCity}
        >
          <Text style={selectedBarangay ? styles.dropdownText : styles.dropdownPlaceholder}>
            {selectedBarangay?.name || (selectedCity ? 'Select Barangay' : 'Select City first')}
          </Text>
          <Ionicons name="chevron-down" size={20} color={TEXT_SECONDARY} />
        </TouchableOpacity>

        {/* Street Address */}
        <Text style={styles.dropdownLabel}>Street / House No. / Building</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., 123 Rizal Street, Purok 5"
          placeholderTextColor={TEXT_SECONDARY}
          value={streetAddress}
          onChangeText={setStreetAddress}
        />

        {/* Complete Address Preview */}
        {completeAddress && (
          <View style={styles.addressPreview}>
            <Ionicons name="location" size={16} color={PRIMARY_COLOR} />
            <Text style={styles.addressPreviewText}>{completeAddress}</Text>
          </View>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Birthday <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={styles.input}
          placeholder="MM/DD/YYYY"
          placeholderTextColor={TEXT_SECONDARY}
          value={birthday}
          onChangeText={handleBirthdayChange}
          keyboardType="numeric"
          maxLength={10}
        />
        {birthday.length === 10 && (
          <View style={styles.birthdayHint}>
            <Ionicons name="checkmark-circle" size={16} color={SUCCESS_COLOR} />
            <Text style={styles.birthdayHintText}>Date format: MM/DD/YYYY</Text>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      <Text style={styles.subsectionTitle}>Government-Issued ID</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>ID Type</Text>
        <View style={styles.idTypeContainer}>
          {['Driver\'s License', 'National ID', 'PhilHealth', 'SSS', 'Voter\'s ID', 'Other'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.idTypeChip,
                governmentIdType === type && styles.idTypeChipActive,
              ]}
              onPress={() => setGovernmentIdType(type)}
            >
              <Text
                style={[
                  styles.idTypeChipText,
                  governmentIdType === type && styles.idTypeChipTextActive,
                ]}
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {renderImageUploader('Government ID Photo', governmentIdImage, setGovernmentIdImage, true, [4, 3])}

      <View style={styles.optionalSection}>
        <View style={styles.optionalHeader}>
          <Ionicons name="flash" size={18} color={WARNING_COLOR} />
          <Text style={styles.optionalTitle}>Faster Verification (Optional)</Text>
        </View>
        <Text style={styles.optionalText}>
          Upload additional IDs for faster verification processing
        </Text>
        {renderImageUploader('Driver\'s License', driversLicenseImage, setDriversLicenseImage, false, [4, 3])}
        {renderImageUploader('National ID', nationalIdImage, setNationalIdImage, false, [4, 3])}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <View style={styles.sectionHeader}>
        <Ionicons name="construct-outline" size={28} color={PRIMARY_COLOR} />
        <Text style={styles.sectionTitle}>Skills & Experience</Text>
      </View>
      <Text style={styles.sectionSubtitle}>
        Tell us about your mechanical expertise
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Primary Skill <Text style={styles.required}>*</Text>
        </Text>
        <View style={styles.skillsContainer}>
          {[
            'Engine Repair',
            'Electrical',
            'Tire Service',
            'Oil Change',
            'Brake Repair',
            'Transmission',
            'AC Repair',
            'General Maintenance',
          ].map((skill) => (
            <TouchableOpacity
              key={skill}
              style={[
                styles.skillChip,
                primarySkill === skill && styles.skillChipActive,
              ]}
              onPress={() => setPrimarySkill(skill)}
            >
              <Text
                style={[
                  styles.skillChipText,
                  primarySkill === skill && styles.skillChipTextActive,
                ]}
              >
                {skill}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={[styles.input, { marginTop: 12 }]}
          placeholder="Or type your specialty..."
          placeholderTextColor={TEXT_SECONDARY}
          value={primarySkill}
          onChangeText={setPrimarySkill}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Years of Experience <Text style={styles.required}>*</Text>
        </Text>
        <View style={styles.experienceContainer}>
          {['< 1', '1-2', '3-5', '5-10', '10+'].map((years) => (
            <TouchableOpacity
              key={years}
              style={[
                styles.experienceChip,
                yearsOfExperience === years && styles.experienceChipActive,
              ]}
              onPress={() => setYearsOfExperience(years)}
            >
              <Text
                style={[
                  styles.experienceChipText,
                  yearsOfExperience === years && styles.experienceChipTextActive,
                ]}
              >
                {years} {years !== '< 1' && years !== '10+' ? 'yrs' : years === '10+' ? 'yrs' : 'yr'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Previous Workplaces (Optional)</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          placeholder="List previous shops or employers..."
          placeholderTextColor={TEXT_SECONDARY}
          value={previousWorkplaces}
          onChangeText={setPreviousWorkplaces}
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={styles.optionalSection}>
        <View style={styles.optionalHeader}>
          <Ionicons name="flash" size={18} color={WARNING_COLOR} />
          <Text style={styles.optionalTitle}>Faster Verification (Optional)</Text>
        </View>
        <Text style={styles.optionalText}>
          TESDA or other training certificates speed up verification
        </Text>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Training/Certifications</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., TESDA NC II, etc."
            placeholderTextColor={TEXT_SECONDARY}
            value={trainingCertificates}
            onChangeText={setTrainingCertificates}
          />
        </View>
        {renderImageUploader('Certificate Photo', certificateImage, setCertificateImage, false, [4, 3])}
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <View style={styles.sectionHeader}>
        <Ionicons name="camera-outline" size={28} color={PRIMARY_COLOR} />
        <Text style={styles.sectionTitle}>Photo Verification</Text>
      </View>
      <Text style={styles.sectionSubtitle}>
        Upload photos to verify your identity
      </Text>

      <View style={styles.photoInstructions}>
        <Ionicons name="information-circle" size={20} color={PRIMARY_COLOR} />
        <Text style={styles.photoInstructionsText}>
          For the selfie with ID, hold your government ID next to your face so both are clearly visible.
        </Text>
      </View>

      {renderImageUploader(
        'Selfie Holding Your ID',
        selfieWithId,
        setSelfieWithId,
        true,
        [1, 1]
      )}

      {renderImageUploader(
        'Profile Picture',
        profilePicture,
        setProfilePicture,
        true,
        [1, 1]
      )}

      <View style={styles.photoTips}>
        <Text style={styles.photoTipsTitle}>📷 Photo Tips:</Text>
        <Text style={styles.photoTip}>• Use good lighting</Text>
        <Text style={styles.photoTip}>• Keep your face and ID clearly visible</Text>
        <Text style={styles.photoTip}>• Avoid blurry photos</Text>
        <Text style={styles.photoTip}>• Remove sunglasses or hats</Text>
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <View style={styles.sectionHeader}>
        <Ionicons name="business-outline" size={28} color={PRIMARY_COLOR} />
        <Text style={styles.sectionTitle}>Business / Shop Information</Text>
      </View>
      <Text style={styles.sectionSubtitle}>
        Let us know about your work setup
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          Do you work in a motor shop? <Text style={styles.required}>*</Text>
        </Text>
        <View style={styles.yesNoContainer}>
          <TouchableOpacity
            style={[
              styles.yesNoBtn,
              worksInShop === true && styles.yesNoBtnActive,
            ]}
            onPress={() => setWorksInShop(true)}
          >
            <Ionicons
              name={worksInShop === true ? 'checkmark-circle' : 'ellipse-outline'}
              size={24}
              color={worksInShop === true ? '#FFFFFF' : PRIMARY_COLOR}
            />
            <Text
              style={[
                styles.yesNoBtnText,
                worksInShop === true && styles.yesNoBtnTextActive,
              ]}
            >
              Yes
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.yesNoBtn,
              worksInShop === false && styles.yesNoBtnActive,
            ]}
            onPress={() => setWorksInShop(false)}
          >
            <Ionicons
              name={worksInShop === false ? 'checkmark-circle' : 'ellipse-outline'}
              size={24}
              color={worksInShop === false ? '#FFFFFF' : PRIMARY_COLOR}
            />
            <Text
              style={[
                styles.yesNoBtnText,
                worksInShop === false && styles.yesNoBtnTextActive,
              ]}
            >
              No (Freelance)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {worksInShop === true && (
        <>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Shop Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter shop name"
              placeholderTextColor={TEXT_SECONDARY}
              value={shopName}
              onChangeText={setShopName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Shop Address</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Complete shop address"
              placeholderTextColor={TEXT_SECONDARY}
              value={shopAddress}
              onChangeText={setShopAddress}
              multiline
              numberOfLines={2}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Shop Contact Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Shop phone number"
              placeholderTextColor={TEXT_SECONDARY}
              value={shopContactNumber}
              onChangeText={setShopContactNumber}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.optionalSection}>
            <View style={styles.optionalHeader}>
              <Ionicons name="flash" size={18} color={WARNING_COLOR} />
              <Text style={styles.optionalTitle}>Faster Verification</Text>
            </View>
            {renderImageUploader('Shop Photo', shopPhoto, setShopPhoto, false, [16, 9])}
          </View>
        </>
      )}

      {worksInShop === false && (
        <View style={styles.freelanceInfo}>
          <Ionicons name="walk-outline" size={40} color={PRIMARY_COLOR} />
          <Text style={styles.freelanceTitle}>Freelance Mechanic</Text>
          <Text style={styles.freelanceText}>
            You'll be able to accept service requests from customers and travel to their location.
          </Text>
        </View>
      )}

      <View style={styles.submitSection}>
        <View style={styles.termsContainer}>
          <Ionicons name="shield-checkmark" size={20} color={SUCCESS_COLOR} />
          <Text style={styles.termsText}>
            By submitting, you agree to our verification process and terms of service. Your information will be kept secure.
          </Text>
        </View>
      </View>
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={TEXT_PRIMARY} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Mechanic Verification</Text>
          <Text style={styles.headerSubtitle}>Step {currentStep} of {totalSteps}</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      {renderProgressBar()}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderCurrentStep()}
      </ScrollView>

      {/* Navigation Buttons */}
      <View style={styles.navigationButtons}>
        {currentStep > 1 && (
          <TouchableOpacity style={styles.prevBtn} onPress={prevStep}>
            <Ionicons name="arrow-back" size={20} color={PRIMARY_COLOR} />
            <Text style={styles.prevBtnText}>Back</Text>
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }} />
        {currentStep < totalSteps ? (
          <TouchableOpacity style={styles.nextBtn} onPress={nextStep}>
            <Text style={styles.nextBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Submit Verification</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Region Picker Modal */}
      <Modal
        visible={showRegionPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowRegionPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Region</Text>
              <TouchableOpacity
                style={styles.pickerModalClose}
                onPress={() => setShowRegionPicker(false)}
              >
                <Ionicons name="close" size={24} color={TEXT_PRIMARY} />
              </TouchableOpacity>
            </View>
            {addressLoading && regions.length === 0 ? (
              <View style={styles.pickerLoading}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.pickerLoadingText}>Loading regions...</Text>
              </View>
            ) : (
              <FlatList
                data={regions}
                keyExtractor={(item) => item.code}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      selectedRegion?.code === item.code && styles.pickerItemSelected,
                    ]}
                    onPress={() => handleSelectRegion(item)}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedRegion?.code === item.code && styles.pickerItemTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {selectedRegion?.code === item.code && (
                      <Ionicons name="checkmark" size={20} color={PRIMARY_COLOR} />
                    )}
                  </TouchableOpacity>
                )}
                style={styles.pickerList}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Province Picker Modal */}
      <Modal
        visible={showProvincePicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowProvincePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Province</Text>
              <TouchableOpacity
                style={styles.pickerModalClose}
                onPress={() => setShowProvincePicker(false)}
              >
                <Ionicons name="close" size={24} color={TEXT_PRIMARY} />
              </TouchableOpacity>
            </View>
            {addressLoading ? (
              <View style={styles.pickerLoading}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.pickerLoadingText}>Loading provinces...</Text>
              </View>
            ) : provinces.length === 0 ? (
              <View style={styles.pickerEmpty}>
                <Ionicons name="alert-circle-outline" size={48} color={BORDER_COLOR} />
                <Text style={styles.pickerEmptyText}>No provinces found</Text>
              </View>
            ) : (
              <FlatList
                data={provinces}
                keyExtractor={(item) => item.code}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      selectedProvince?.code === item.code && styles.pickerItemSelected,
                    ]}
                    onPress={() => handleSelectProvince(item)}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedProvince?.code === item.code && styles.pickerItemTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {selectedProvince?.code === item.code && (
                      <Ionicons name="checkmark" size={20} color={PRIMARY_COLOR} />
                    )}
                  </TouchableOpacity>
                )}
                style={styles.pickerList}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* City/Municipality Picker Modal */}
      <Modal
        visible={showCityPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCityPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select City / Municipality</Text>
              <TouchableOpacity
                style={styles.pickerModalClose}
                onPress={() => setShowCityPicker(false)}
              >
                <Ionicons name="close" size={24} color={TEXT_PRIMARY} />
              </TouchableOpacity>
            </View>
            {addressLoading ? (
              <View style={styles.pickerLoading}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.pickerLoadingText}>Loading cities...</Text>
              </View>
            ) : cities.length === 0 ? (
              <View style={styles.pickerEmpty}>
                <Ionicons name="alert-circle-outline" size={48} color={BORDER_COLOR} />
                <Text style={styles.pickerEmptyText}>No cities found</Text>
              </View>
            ) : (
              <FlatList
                data={cities}
                keyExtractor={(item) => item.code}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      selectedCity?.code === item.code && styles.pickerItemSelected,
                    ]}
                    onPress={() => handleSelectCity(item)}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedCity?.code === item.code && styles.pickerItemTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {selectedCity?.code === item.code && (
                      <Ionicons name="checkmark" size={20} color={PRIMARY_COLOR} />
                    )}
                  </TouchableOpacity>
                )}
                style={styles.pickerList}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Barangay Picker Modal */}
      <Modal
        visible={showBarangayPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBarangayPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Barangay</Text>
              <TouchableOpacity
                style={styles.pickerModalClose}
                onPress={() => setShowBarangayPicker(false)}
              >
                <Ionicons name="close" size={24} color={TEXT_PRIMARY} />
              </TouchableOpacity>
            </View>
            {addressLoading ? (
              <View style={styles.pickerLoading}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.pickerLoadingText}>Loading barangays...</Text>
              </View>
            ) : barangays.length === 0 ? (
              <View style={styles.pickerEmpty}>
                <Ionicons name="alert-circle-outline" size={48} color={BORDER_COLOR} />
                <Text style={styles.pickerEmptyText}>No barangays found</Text>
              </View>
            ) : (
              <FlatList
                data={barangays}
                keyExtractor={(item) => item.code}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      selectedBarangay?.code === item.code && styles.pickerItemSelected,
                    ]}
                    onPress={() => handleSelectBarangay(item)}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedBarangay?.code === item.code && styles.pickerItemTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {selectedBarangay?.code === item.code && (
                      <Ionicons name="checkmark" size={20} color={PRIMARY_COLOR} />
                    )}
                  </TouchableOpacity>
                )}
                style={styles.pickerList}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: CARD_BG,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BG_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  headerSubtitle: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    marginTop: 2,
  },
  headerRight: {
    width: 40,
  },
  progressContainer: {
    backgroundColor: CARD_BG,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  progressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BORDER_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressDotActive: {
    backgroundColor: PRIMARY_COLOR,
  },
  progressDotCurrent: {
    borderWidth: 3,
    borderColor: ACCENT_COLOR,
  },
  progressDotText: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_SECONDARY,
  },
  progressDotTextActive: {
    color: '#FFFFFF',
  },
  progressLine: {
    flex: 1,
    height: 3,
    backgroundColor: BORDER_COLOR,
    marginHorizontal: 4,
  },
  progressLineActive: {
    backgroundColor: PRIMARY_COLOR,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  progressLabel: {
    fontSize: 11,
    color: TEXT_SECONDARY,
    textAlign: 'center',
    width: 60,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  stepContent: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginLeft: 10,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: TEXT_SECONDARY,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_PRIMARY,
    marginBottom: 8,
  },
  required: {
    color: PRIMARY_COLOR,
  },
  input: {
    backgroundColor: BG_COLOR,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: TEXT_PRIMARY,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  inputDisabled: {
    backgroundColor: BORDER_COLOR,
    color: TEXT_SECONDARY,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  birthdayHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
  },
  birthdayHintText: {
    fontSize: 12,
    color: '#065F46',
  },
  divider: {
    height: 1,
    backgroundColor: BORDER_COLOR,
    marginVertical: 20,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 16,
  },
  idTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  idTypeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: BG_COLOR,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  idTypeChipActive: {
    backgroundColor: PRIMARY_COLOR,
    borderColor: PRIMARY_COLOR,
  },
  idTypeChipText: {
    fontSize: 13,
    color: TEXT_PRIMARY,
  },
  idTypeChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  uploaderContainer: {
    marginBottom: 16,
  },
  uploaderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  uploaderLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  uploadButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: BG_COLOR,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: BORDER_COLOR,
    borderStyle: 'dashed',
  },
  uploadBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: PRIMARY_COLOR,
  },
  imagePreviewContainer: {
    position: 'relative',
    alignItems: 'center',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: BG_COLOR,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
  },
  optionalSection: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  optionalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  optionalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F57C00',
  },
  optionalText: {
    fontSize: 13,
    color: '#7B5800',
    marginBottom: 16,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: BG_COLOR,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  skillChipActive: {
    backgroundColor: PRIMARY_COLOR,
    borderColor: PRIMARY_COLOR,
  },
  skillChipText: {
    fontSize: 13,
    color: TEXT_PRIMARY,
  },
  skillChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  experienceContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  experienceChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: BG_COLOR,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    alignItems: 'center',
  },
  experienceChipActive: {
    backgroundColor: PRIMARY_COLOR,
    borderColor: PRIMARY_COLOR,
  },
  experienceChipText: {
    fontSize: 13,
    color: TEXT_PRIMARY,
    fontWeight: '500',
  },
  experienceChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  photoInstructions: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EBF5FF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },
  photoInstructionsText: {
    flex: 1,
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 20,
  },
  photoTips: {
    backgroundColor: BG_COLOR,
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  photoTipsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 8,
  },
  photoTip: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    marginBottom: 4,
  },
  yesNoContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  yesNoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    backgroundColor: BG_COLOR,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: BORDER_COLOR,
  },
  yesNoBtnActive: {
    backgroundColor: PRIMARY_COLOR,
    borderColor: PRIMARY_COLOR,
  },
  yesNoBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  yesNoBtnTextActive: {
    color: '#FFFFFF',
  },
  freelanceInfo: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  freelanceTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginTop: 12,
  },
  freelanceText: {
    fontSize: 14,
    color: TEXT_SECONDARY,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 20,
  },
  submitSection: {
    marginTop: 24,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#ECFDF5',
    padding: 14,
    borderRadius: 12,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    lineHeight: 18,
  },
  navigationButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: CARD_BG,
    borderTopWidth: 1,
    borderTopColor: BORDER_COLOR,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
  },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: PRIMARY_COLOR,
  },
  prevBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: PRIMARY_COLOR,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    backgroundColor: PRIMARY_COLOR,
  },
  nextBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: SUCCESS_COLOR,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // ============ Address Dropdown Styles ============
  gpsLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    marginBottom: 16,
  },
  gpsLocationBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  coordinatesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  coordinatesText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
  },
  dropdownLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT_SECONDARY,
    marginBottom: 6,
    marginTop: 12,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: BG_COLOR,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  dropdownDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  dropdownText: {
    fontSize: 15,
    color: TEXT_PRIMARY,
    flex: 1,
  },
  dropdownPlaceholder: {
    fontSize: 15,
    color: TEXT_SECONDARY,
    flex: 1,
  },
  addressPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 16,
    padding: 14,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  addressPreviewText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
    lineHeight: 20,
  },

  // ============ Picker Modal Styles ============
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: CARD_BG,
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
    borderBottomColor: BORDER_COLOR,
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  pickerModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BG_COLOR,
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
    borderBottomColor: BORDER_COLOR,
  },
  pickerItemSelected: {
    backgroundColor: '#FEE2E2',
    marginHorizontal: -20,
    paddingHorizontal: 20,
    borderRadius: 0,
  },
  pickerItemText: {
    fontSize: 15,
    color: TEXT_PRIMARY,
  },
  pickerItemTextSelected: {
    color: PRIMARY_COLOR,
    fontWeight: '600',
  },
  pickerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  pickerLoadingText: {
    marginTop: 16,
    fontSize: 14,
    color: TEXT_SECONDARY,
  },
  pickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  pickerEmptyText: {
    marginTop: 16,
    fontSize: 14,
    color: TEXT_SECONDARY,
  },
});

