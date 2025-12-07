import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type ButtonVariant = 'primary' | 'secondary' | 'outline';

interface ButtonProps {
  label: string;
  onPress: () => void;
  iconName?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  style?: ViewStyle;
}

const PRIMARY_COLOR = '#8B1E3F';
const SECONDARY_BACKGROUND = '#8B1E3F';
const SECONDARY_TEXT = '#FFFFFF';

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  iconName,
  disabled,
  loading,
  variant = 'primary',
  style,
}) => {
  const isDisabled = disabled || loading;

  const getBackgroundColor = () => {
    if (variant === 'outline') {
      return 'transparent';
    }
    if (variant === 'secondary') {
      return SECONDARY_BACKGROUND;
    }
    return PRIMARY_COLOR;
  };

  const getTextColor = () => {
    if (variant === 'outline') {
      return PRIMARY_COLOR;
    }
    if (variant === 'secondary') {
      return SECONDARY_TEXT;
    }
    return '#FFFFFF';
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: getBackgroundColor(), borderColor: PRIMARY_COLOR },
        isDisabled && styles.disabled,
        style,
      ]}
      activeOpacity={0.8}
      onPress={onPress}
      disabled={isDisabled}>
      {loading ? (
        <ActivityIndicator color={getTextColor()} />
      ) : (
        <>
          {iconName && (
            <Ionicons
              name={iconName}
              size={18}
              color={getTextColor()}
              style={styles.icon}
            />
          )}
          <Text style={[styles.label, { color: getTextColor() }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  icon: {
    marginRight: 8,
  },
  disabled: {
    opacity: 0.6,
  },
});



