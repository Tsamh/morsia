// Themes clair (par defaut) et sombre. Les styles sont recalcules quand on change
// de theme grace a createStyles, qui garde un StyleSheet par palette.
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

const light = {
  bg: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceRaised: '#F0F2F5',
  surfaceHover: '#E7EAEF',
  border: '#E2E5EA',
  borderStrong: '#CBD0D8',
  text: '#0E1116',
  textMuted: '#5A6372',
  textFaint: '#9AA1AD',
  accent: '#F04A23',
  accentHover: '#FF5A36',
  accentSoft: 'rgba(240, 74, 35, 0.10)',
  onAccent: '#FFFFFF',
  dot: '#16A34A',
  dotSoft: 'rgba(22, 163, 74, 0.10)',
  ai: '#6A56F0',
  aiSoft: 'rgba(106, 86, 240, 0.10)',
  shadow: 'rgba(16, 24, 40, 0.10)',
};

export type Colors = typeof light;

const dark: Colors = {
  bg: '#0A0C10',
  surface: '#12151B',
  surfaceRaised: '#181C24',
  surfaceHover: '#1F242E',
  border: '#232833',
  borderStrong: '#323946',
  text: '#F3F5F8',
  textMuted: '#8B93A3',
  textFaint: '#5C6474',
  accent: '#FF5A36',
  accentHover: '#FF6E4F',
  accentSoft: 'rgba(255, 90, 54, 0.14)',
  onAccent: '#FFFFFF',
  dot: '#3DDC63',
  dotSoft: 'rgba(61, 220, 99, 0.14)',
  ai: '#8B7CFF',
  aiSoft: 'rgba(139, 124, 255, 0.14)',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

export type Mode = 'light' | 'dark';
const PALETTES: Record<Mode, Colors> = { light, dark };

type Ctx = { mode: Mode; toggle: () => void; colors: Colors };
const ThemeContext = createContext<Ctx>({ mode: 'light', toggle: () => {}, colors: light });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('light');
  const value = useMemo(
    () => ({ mode, toggle: () => setMode((m) => (m === 'light' ? 'dark' : 'light')), colors: PALETTES[mode] }),
    [mode],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// Fabrique un hook de styles dependant de la palette courante.
export function createStyles<T extends StyleSheet.NamedStyles<T>>(make: (c: Colors) => T) {
  const cache = new Map<Colors, T>();
  return function useStyles(): T {
    const { colors } = useTheme();
    let styles = cache.get(colors);
    if (!styles) {
      styles = StyleSheet.create(make(colors));
      cache.set(colors, styles);
    }
    return styles;
  };
}

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const mono = Platform.select({
  web: 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace',
  ios: 'Menlo',
  default: 'monospace',
});

export const font = Platform.select({
  web: 'Inter, "SF Pro Text", -apple-system, "Segoe UI", Roboto, system-ui, sans-serif',
  default: undefined,
});
