// Onglet Labo IA : emplacements des futures fonctions intelligentes.
// Rien n est branche pour l instant, les boutons affichent seulement un avis.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useLang } from './i18n';
import { createStyles, font, radius, useTheme } from './theme';
import { FadeIn, stagger } from './motion';
import { IconName, MorseGlyph } from './ui';
import { PressableScale } from './PressableScale';

type Feature = { key: 'scan' | 'listen' | 'speak'; icon: IconName; title: string; desc: string; action: string };

export default function LabScreen() {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t } = useLang();
  const [notice, setNotice] = useState<string | null>(null);

  const features: Feature[] = [
    { key: 'scan', icon: 'scan-outline', title: t.scanTitle, desc: t.scanDesc, action: t.scanAction },
    { key: 'listen', icon: 'ear-outline', title: t.listenTitle, desc: t.listenDesc, action: t.listenAction },
    { key: 'speak', icon: 'mic-outline', title: t.speakTitle, desc: t.speakDesc, action: t.speakAction },
  ];

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <FadeIn delay={stagger(0)}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>{t.labTitle}</Text>
          <Text style={styles.heroSub}>{t.labSubtitle}</Text>
        </View>
      </FadeIn>

      {features.map((f, i) => (
        <FadeIn key={f.key} delay={stagger(i + 1, 90)}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.icon}>
                <Ionicons name={f.icon} size={22} color={c.ai} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{f.title}</Text>
              </View>
            </View>
            <Text style={styles.desc}>{f.desc}</Text>

            {/* Zone d apercu : la ou s affichera la camera, l onde sonore ou la transcription */}
            <View style={styles.preview}>
              <Preview kind={f.key} />
            </View>

            <View style={styles.actionRow}>
              <PressableScale
                onPress={() => setNotice(f.key)}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                  styles.action,
                  hovered && styles.actionHover,
                ]}
                accessibilityRole="button"
              >
                <Ionicons name={f.icon} size={16} color={c.textMuted} />
                <Text style={styles.actionText}>{f.action}</Text>
              </PressableScale>
              {/* Scanner : on peut aussi choisir une image dans la galerie */}
              {f.key === 'scan' && (
                <PressableScale
                  onPress={() => setNotice(f.key)}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                    styles.gallery,
                    hovered && styles.actionHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t.openGallery}
                >
                  <Ionicons name="images-outline" size={18} color={c.textMuted} />
                </PressableScale>
              )}
            </View>
            {notice === f.key && <Text style={styles.notice}>{t.notYet}</Text>}
          </View>
        </FadeIn>
      ))}
    </ScrollView>
  );
}

// Illustrations des zones a venir : viseur, onde sonore, parole vers morse.
const WAVE = [6, 10, 6, 0, 6, 22, 22, 22, 6, 0, 6, 10, 6, 0, 6, 22, 6];

function Preview({ kind }: { kind: Feature['key'] }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  if (kind === 'scan') {
    return (
      <View style={styles.viewfinder}>
        {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
          <View key={c} style={[styles.corner, styles[c]]} />
        ))}
        <MorseGlyph code="... --- ..." size={7} />
      </View>
    );
  }
  if (kind === 'listen') {
    return (
      <View style={styles.wave}>
        {WAVE.map((h, i) => (
          <View key={i} style={[styles.bar, { height: 4 + h * 1.6, opacity: h ? 0.9 : 0.25 }]} />
        ))}
      </View>
    );
  }
  return (
    <View style={styles.speak}>
      <Text style={styles.quote}>« SOS »</Text>
      <Ionicons name="arrow-forward" size={16} color={c.textFaint} />
      <MorseGlyph code="...---..." size={7} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  scroll: { padding: 16, gap: 14 },
  hero: { paddingVertical: 8, paddingHorizontal: 4 },
  heroTitle: { color: c.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.5, fontFamily: font },
  heroSub: { color: c.textMuted, fontSize: 15, marginTop: 4, fontFamily: font },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: c.aiSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: c.text, fontSize: 17, fontWeight: '700', fontFamily: font },
  desc: { color: c.textMuted, fontSize: 14.5, lineHeight: 21, marginTop: 10, fontFamily: font },
  preview: {
    marginTop: 14,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.borderStrong,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewfinder: { width: 170, height: 56, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 16, height: 16, borderColor: c.ai },
  tl: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 6 },
  tr: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 6 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 6 },
  br: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 6 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bar: { width: 5, borderRadius: 3, backgroundColor: c.ai },
  speak: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  quote: { color: c.textMuted, fontSize: 16, fontWeight: '600', fontFamily: font },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  gallery: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
  },
  action: {
    flex: 1,
    height: 42,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
  },
  actionHover: { backgroundColor: c.surfaceHover },
  actionText: { color: c.textMuted, fontSize: 14, fontWeight: '600', fontFamily: font },
  notice: { color: c.ai, fontSize: 13, marginTop: 8, textAlign: 'center', fontFamily: font },
}));
