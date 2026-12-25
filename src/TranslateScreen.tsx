// Onglet Traduire : on ecrit du texte et le morse est genere (ou l inverse).
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { useLang } from './i18n';
import { morseToText, textToMorse } from './morse';
import { createStyles, font, mono, useTheme } from './theme';
import { Button, Card, CopyButton, Label, MorseGlyph, Segmented } from './ui';
import { FadeIn, stagger } from './motion';
import type { useMorsePlayer } from './useMorsePlayer';
import { PressableScale } from './PressableScale';

type Dir = 'toMorse' | 'toText';

export default function TranslateScreen({ player }: { player: ReturnType<typeof useMorsePlayer> }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t } = useLang();
  const [dir, setDir] = useState<Dir>('toMorse');
  const [input, setInput] = useState('');
  const [current, setCurrent] = useState<number | null>(null); // lettre jouee

  const toMorse = dir === 'toMorse';
  const output = toMorse ? textToMorse(input) : morseToText(input);
  const text = toMorse ? input.trim() : output;
  const morse = toMorse ? output : input.trim();

  const swap = () => {
    player.stop();
    setDir(toMorse ? 'toText' : 'toMorse');
    setInput(output);
  };

  const play = () => {
    if (player.playing) return player.stop();
    void player.play(morse, { onToken: setCurrent });
  };

  // Morse affiche lettre par lettre pour surligner celle qui est jouee.
  const tokens = morse.split(/\s+/).filter(Boolean);

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <FadeIn delay={stagger(0)}>
        <View style={styles.dirRow}>
          <Segmented<Dir>
            value={dir}
            onChange={(d) => {
              if (d !== dir) swap();
            }}
            options={[
              { value: 'toMorse', label: t.textToMorse },
              { value: 'toText', label: t.morseToText },
            ]}
          />
          <PressableScale onPress={swap} style={styles.swap} accessibilityLabel={t.swap}>
            <Ionicons name="swap-vertical" size={18} color={c.text} />
          </PressableScale>
        </View>
      </FadeIn>

      <FadeIn key={`in-${dir}`} delay={stagger(1)}>
        <Card>
          <Label
            right={
              <View style={styles.labelRight}>
                <Text style={styles.count}>
                  {input.length} {t.chars}
                </Text>
                {input !== '' && (
                  <PressableScale onPress={() => setInput('')} accessibilityLabel={t.clear} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color={c.textFaint} />
                  </PressableScale>
                )}
              </View>
            }
          >
            {toMorse ? t.inputText : t.inputMorse}
          </Label>
          <TextInput
            value={input}
            onChangeText={(v) => {
              player.stop();
              setCurrent(null);
              setInput(v);
            }}
            placeholder={toMorse ? t.placeholderText : t.placeholderMorse}
            placeholderTextColor={c.textFaint}
            multiline
            autoCorrect={toMorse}
            autoCapitalize={toMorse ? 'sentences' : 'none'}
            style={[styles.input, !toMorse && styles.inputMono]}
          />
        </Card>
      </FadeIn>

      <FadeIn key={`out-${dir}`} delay={stagger(2)}>
        <Card style={styles.outputCard}>
          <Label>{t.output}</Label>
          {output === '' ? (
            <Text style={styles.empty}>{t.outputEmpty}</Text>
          ) : toMorse ? (
            <View style={styles.tokens}>
              {tokens.map((tk, i) => (
                <View key={i} style={[styles.token, i === current && styles.tokenActive]}>
                  {tk === '/' ? <Text style={styles.slash}>/</Text> : <MorseGlyph code={tk} size={9} />}
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.textOut}>{output}</Text>
          )}

          <View style={styles.actions}>
            <Button
              compact
              flex
              variant="primary"
              icon={player.playing ? 'stop' : 'play'}
              label={player.playing ? t.stop : t.play}
              onPress={play}
              disabled={!player.playing && morse === ''}
            />
            <CopyButton flex label={t.inputMorse} value={morse} />
            <CopyButton flex label={t.inputText} value={text} />
          </View>
        </Card>
      </FadeIn>
    </ScrollView>
  );
}

const useStyles = createStyles((c) => ({
  scroll: { padding: 16, gap: 14 },
  dirRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { color: c.textFaint, fontSize: 12, fontFamily: font },
  input: {
    minHeight: 120,
    color: c.text,
    fontSize: 20,
    lineHeight: 28,
    fontFamily: font,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
  inputMono: { fontFamily: mono, fontSize: 18 },
  labelRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  outputCard: { backgroundColor: c.surfaceRaised },
  empty: { color: c.textFaint, fontSize: 16, fontFamily: font, minHeight: 60 },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 8 },
  token: { height: 30, paddingHorizontal: 7, borderRadius: 8, justifyContent: 'center' },
  tokenActive: { backgroundColor: c.surfaceHover, borderWidth: 1, borderColor: c.borderStrong },
  slash: { color: c.textFaint, fontSize: 20, fontFamily: mono },
  textOut: { color: c.text, fontSize: 22, lineHeight: 32, fontWeight: '600', fontFamily: font, letterSpacing: 1 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
}));
