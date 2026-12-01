import { MD3LightTheme, configureFonts } from 'react-native-paper';
import { TempleBranding } from './brandingService';

const fontConfig = {
  fontFamily: 'System',
};

// Single Unified TIRTHA Website Color Palette across entire application
export const generateTheme = (_branding: TempleBranding | null, _isDark: boolean = false) => {
  return {
    ...MD3LightTheme,
    fonts: configureFonts({ config: fontConfig }),
    colors: {
      ...MD3LightTheme.colors,
      primary: '#652D27', // Divine Maroon (Website Primary)
      secondary: '#C69A45', // Antique Gold (Website Accent)
      background: '#FAF7EF', // Sacred Ivory (Website Background)
      surface: '#FFFFFF', // Pure White (Card Background)
      surfaceVariant: '#EDE2CF', // Soft Sand (Section Tint)
      onSurface: '#49332C', // Temple Brown (Main Text)
      onSurfaceVariant: '#7A6658', // Muted Text
      outline: '#EDE2CF', // Soft Sand Border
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
};
