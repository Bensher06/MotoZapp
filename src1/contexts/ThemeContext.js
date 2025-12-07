import React, { createContext, useContext, useState } from 'react';

const palettes = {
  dark: {
    mode: 'dark',
    background: '#020617',
    surface: '#0f172a',
    surfaceAlt: '#020617',
    primary: '#1e3a8a',
    danger: '#dc2626',
    textPrimary: '#ffffff',
    textSecondary: '#e5e7eb',
    textMuted: '#9ca3af',
    border: '#1f2937',
    tabActive: '#1e3a8a',
    tabInactive: '#64748b',
  },
  light: {
    mode: 'light',
    background: '#f9fafb',
    surface: '#ffffff',
    surfaceAlt: '#f3f4f6',
    primary: '#1d4ed8',
    danger: '#dc2626',
    textPrimary: '#020617',
    textSecondary: '#4b5563',
    textMuted: '#6b7280',
    border: '#e5e7eb',
    tabActive: '#1d4ed8',
    tabInactive: '#9ca3af',
  },
};

const ThemeContext = createContext({
  mode: 'dark',
  colors: palettes.dark,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('dark');

  const value = {
    mode,
    colors: palettes[mode],
    toggleTheme: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}


