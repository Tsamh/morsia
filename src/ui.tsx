// Briques d interface reutilisables : carte, boutons, copie, badge.
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { ComponentProps, ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, StyleProp, Text, View, ViewStyle } from 'react-native';

import { PressableScale } from './PressableScale';

import { useLang } from './i18n';
import { createStyles, font, radius, useTheme } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Label({ children, right }: { children: string; right?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label}>{children}</Text>
      {right}
    </View>
  );
}

type ButtonProps = {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  flex?: boolean;
  compact?: boolean;
  iconOnly?: boolean; // le libelle sert alors seulement a l accessibilite
};

export function Button({
  label,
  icon,
  onPress,
  variant = 'secondary',
  disabled,
  flex,
  compact,
  iconOnly,
}: ButtonProps) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const fg = variant === 'primary' ? c.onAccent : c.text;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.btn,
        compact && styles.btnCompact,
        iconOnly && styles.btnIcon,
        variant === 'primary' && styles.btnPrimary,
        variant === 'secondary' && styles.btnSecondary,
        variant === 'ghost' && styles.btnGhost,
        hovered && !disabled && (variant === 'primary' ? styles.btnPrimaryHover : styles.btnHover),
        pressed && !disabled && styles.btnPressed,
        disabled && styles.btnDisabled,
        flex && { flex: 1 },
      ]}
    >
      {icon && <Ionicons name={icon} size={compact ? 16 : 18} color={fg} />}
      {!iconOnly && (
        <Text style={[styles.btnText, compact && styles.btnTextCompact, { color: fg }]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

// Bouton de copie : passe a "Copie" en vert pendant 1,5 s.
export function CopyButton({ label, value, flex }: { label: string; value: string; flex?: boolean }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t } = useLang();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const copy = async () => {
    await Clipboard.setStringAsync(value);
    setDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1500);
  };

  return (
    <PressableScale
      onPress={copy}
      disabled={value === ''}
      accessibilityRole="button"
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.btn,
        styles.btnCompact,
        styles.btnSecondary,
        hovered && styles.btnHover,
        pressed && styles.btnPressed,
        done && styles.btnDone,
        value === '' && styles.btnDisabled,
        flex && { flex: 1 },
      ]}
    >
      <Ionicons name={done ? 'checkmark' : 'copy-outline'} size={16} color={done ? c.dot : c.text} />
      <Text style={[styles.btnText, styles.btnTextCompact, done && { color: c.dot }]} numberOfLines={1}>
        {done ? t.copied : label}
      </Text>
    </PressableScale>
  );
}

export function Badge({ label, tone = 'ai' }: { label: string; tone?: 'ai' | 'accent' }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const fg = tone === 'ai' ? c.ai : c.accent;
  const bg = tone === 'ai' ? c.aiSoft : c.accentSoft;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

// Selecteur en forme de pilule (langue, sens de traduction). La pastille active
// glisse d une option a l autre au lieu d apparaitre d un coup.
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  small,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  small?: boolean;
}) {
  const styles = useStyles();
  const [layouts, setLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const x = useRef(new Animated.Value(0)).current;
  const w = useRef(new Animated.Value(0)).current;
  const ready = useRef(false);

  const target = layouts[value];
  useEffect(() => {
    if (!target) return;
    if (!ready.current) {
      // Premiere mesure : on place la pastille sans animation
      x.setValue(target.x);
      w.setValue(target.width);
      ready.current = true;
      return;
    }
    const cfg = { useNativeDriver: false, speed: 16, bounciness: 6 };
    Animated.parallel([
      Animated.spring(x, { toValue: target.x, ...cfg }),
      Animated.spring(w, { toValue: target.width, ...cfg }),
    ]).start();
  }, [target?.x, target?.width]);

  return (
    <View style={styles.segment}>
      {target && <Animated.View style={[styles.segmentThumb, { left: x, width: w }]} />}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <PressableScale
            key={o.value}
            scaleTo={0.92}
            onPress={() => onChange(o.value)}
            onLayout={(e) => {
              const { x: lx, width } = e.nativeEvent.layout;
              setLayouts((l) => ({ ...l, [o.value]: { x: lx, width } }));
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.segmentItem, small && styles.segmentItemSmall]}
          >
            <Text style={[styles.segmentText, small && styles.segmentTextSmall, active && styles.segmentTextActive]}>
              {o.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  label: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontFamily: font,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
  },
  btnCompact: { height: 38, paddingHorizontal: 12, gap: 6 },
  btnIcon: { width: 38, paddingHorizontal: 0 },
  btnPrimary: { backgroundColor: c.accent },
  btnPrimaryHover: { backgroundColor: c.accentHover },
  btnSecondary: { backgroundColor: c.surfaceRaised, borderWidth: 1, borderColor: c.border },
  btnGhost: { backgroundColor: 'transparent' },
  btnHover: { backgroundColor: c.surfaceHover },
  btnPressed: { opacity: 0.85 },
  btnDisabled: { opacity: 0.35 },
  btnDone: { borderColor: c.dot, backgroundColor: c.dotSoft },
  btnText: { color: c.text, fontSize: 15, fontWeight: '600', fontFamily: font },
  btnTextCompact: { fontSize: 13.5 },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.pill },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, fontFamily: font },
  segment: {
    flexDirection: 'row',
    backgroundColor: c.surfaceRaised,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    padding: 3,
  },
  segmentItem: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill },
  segmentItemSmall: { paddingHorizontal: 11, paddingVertical: 5 },
  segmentThumb: { position: 'absolute', top: 3, bottom: 3, borderRadius: radius.pill, backgroundColor: c.text },
  segmentText: { color: c.textMuted, fontSize: 14, fontWeight: '600', fontFamily: font },
  segmentTextSmall: { fontSize: 12.5 },
  segmentTextActive: { color: c.bg },
}));

// Code morse dessine : points verts ronds et traits rouges, plus lisible qu une police.
export function MorseGlyph({ code, size = 6 }: { code: string; size?: number }) {
  const { colors: c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.5 }}>
      {code
        .split('')
        .map((s, i) =>
          s === '.' ? (
            <View key={i} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.dot }} />
          ) : s === '-' ? (
            <View
              key={i}
              style={{ width: size * 2.4, height: size, borderRadius: size / 2, backgroundColor: c.accent }}
            />
          ) : null,
        )}
    </View>
  );
}
