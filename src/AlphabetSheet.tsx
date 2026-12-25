// Tableau alphabetique du morse, ouvert par le voyant rouge du panneau.
import { Ionicons } from '@expo/vector-icons';
import { Modal, ScrollView, Text, View } from 'react-native';

import { useLang } from './i18n';
import { DIGITS, LETTERS, PUNCTUATION } from './morse';
import { createStyles, font, radius, useTheme } from './theme';
import { FadeIn, stagger } from './motion';
import { MorseGlyph } from './ui';
import { PressableScale } from './PressableScale';

type Props = {
  visible: boolean;
  onClose: () => void;
  onPlay: (code: string) => void;
};

export default function AlphabetSheet({ visible, onClose, onPlay }: Props) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t } = useLang();
  const sections: [string, Record<string, string>][] = [
    [t.letters, LETTERS],
    [t.digits, DIGITS],
    [t.punctuation, PUNCTUATION],
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <PressableScale scaleTo={1} style={styles.backdrop} onPress={onClose}>
        {/* Le Pressable interieur empeche la fermeture quand on touche la feuille */}
        <PressableScale scaleTo={1} style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{t.tableTitle}</Text>
              <Text style={styles.subtitle}>{t.tableSubtitle}</Text>
            </View>
            <PressableScale onPress={onClose} style={styles.close} accessibilityLabel={t.close}>
              <Ionicons name="close" size={20} color={c.text} />
            </PressableScale>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {sections.map(([title, table], i) => (
              <FadeIn key={title} delay={stagger(i + 1, 90)}>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{title}</Text>
                  <View style={styles.grid}>
                    {Object.entries(table).map(([ch, code]) => (
                      <PressableScale
                        key={ch}
                        scaleTo={0.92}
                        onPress={() => onPlay(code)}
                        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                          styles.cell,
                          hovered && styles.cellHover,
                          pressed && styles.cellPressed,
                        ]}
                      >
                        <Text style={styles.char}>{ch}</Text>
                        <MorseGlyph code={code} size={code.length >= 6 ? 4.5 : code.length === 5 ? 5.5 : 7} />
                      </PressableScale>
                    ))}
                  </View>
                </View>
              </FadeIn>
            ))}
          </ScrollView>
        </PressableScale>
      </PressableScale>
    </Modal>
  );
}

const useStyles = createStyles((c) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '88%',
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.border,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.borderStrong },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8 },
  title: { color: c.text, fontSize: 22, fontWeight: '700', fontFamily: font, letterSpacing: -0.3 },
  subtitle: { color: c.textMuted, fontSize: 13.5, marginTop: 2, fontFamily: font },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 16, paddingBottom: 28 },
  section: { marginTop: 14 },
  sectionTitle: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
    fontFamily: font,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: '31.8%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
  },
  cellHover: { backgroundColor: c.surfaceHover },
  cellPressed: { borderColor: c.accent, backgroundColor: c.accentSoft },
  char: { color: c.text, fontSize: 18, fontWeight: '700', minWidth: 16, textAlign: 'center', fontFamily: font },
}));
