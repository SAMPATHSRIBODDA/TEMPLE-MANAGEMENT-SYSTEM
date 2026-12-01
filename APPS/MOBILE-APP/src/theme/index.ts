import { MD3LightTheme as DefaultTheme } from 'react-native-paper';

// Single Unified TIRTHA Website Color Palette
export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#652D27', // Divine Maroon
    secondary: '#C69A45', // Antique Gold
    background: '#FAF7EF', // Sacred Ivory
    surface: '#FFFFFF', // Pure White
    surfaceVariant: '#EDE2CF', // Soft Sand
    text: '#49332C', // Temple Brown
    onSurface: '#49332C',
    onSurfaceVariant: '#7A6658',
    border: '#EDE2CF',
    outline: '#EDE2CF',
    success: '#2E7D32',
    error: '#9E2A2B',
  },
  spacing: {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
    xxl: 48,
  },
};
