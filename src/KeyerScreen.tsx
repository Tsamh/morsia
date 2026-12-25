// Onglet Emetteur : le panneau, le message en cours et le gros bouton d emission.
// Tout tient dans l ecran : le panneau prend la hauteur restante en gardant ses proportions.
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutRectangle, Platform, Text, View } from 'react-native';

import MorseBoard, { BOARD_H, BOARD_W } from './MorseBoard';
import { useLang } from './i18n';
import { LETTER_GAP_MS, WORD_GAP_MS, classifyPress, decode, isValidPrefix, prefixes, textToMorse } from './morse';
import { createStyles, font, mono, radius, useTheme } from './theme';
import type { Tone } from './tone';
import { FadeIn, stagger } from './motion';
import { PressableScale } from './PressableScale';
import { Button, CopyButton, MorseGlyph } from './ui';
import type { useMorsePlayer } from './useMorsePlayer';

type Props = {
  tone: Tone;
  player: ReturnType<typeof useMorsePlayer>;
  onOpenTable: () => void;
  // Code en cours de lecture depuis le tableau, pour allumer le panneau.
  externalCode: string;
  muted: boolean;
  onToggleMute: () => void;
};

export default function KeyerScreen({ tone, player, onOpenTable, externalCode, muted, onToggleMute }: Props) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t } = useLang();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [pressing, setPressing] = useState(false);
  const [area, setArea] = useState<LayoutRectangle | null>(null); // place libre pour le panneau

  const codeRef = useRef('');
  const pressStart = useRef(0);
  const letterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wordTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateCode = (c: string) => {
    codeRef.current = c;
    setCode(c);
  };

  const clearTimers = () => {
    if (letterTimer.current) clearTimeout(letterTimer.current);
    if (wordTimer.current) clearTimeout(wordTimer.current);
  };

  // --- Saisie manuelle au bouton -----------------------------------------
  const keyDown = useCallback(() => {
    if (pressStart.current) return; // touche deja enfoncee (repetition clavier)
    player.stop();
    clearTimers();
    pressStart.current = Date.now();
    setPressing(true);
    tone.start();
  }, [tone, player]);

  const keyUp = useCallback(() => {
    if (!pressStart.current) return;
    tone.stop();
    setPressing(false);
    const symbol = classifyPress(Date.now() - pressStart.current);
    pressStart.current = 0;
    updateCode(codeRef.current + symbol);

    letterTimer.current = setTimeout(() => {
      const letter = decode(codeRef.current);
      setMessage((m) => m + letter);
      updateCode('');
    }, LETTER_GAP_MS);
    wordTimer.current = setTimeout(() => {
      setMessage((m) => (m === '' || m.endsWith(' ') ? m : m + ' '));
    }, WORD_GAP_MS);
  }, [tone]);

  // Barre d espace au clavier dans le navigateur.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const isTyping = () => {
      const el = document.activeElement;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
    };
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping()) {
        e.preventDefault();
        keyDown();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping()) {
        e.preventDefault();
        keyUp();
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [keyDown, keyUp]);

  useEffect(
    () => () => {
      clearTimers();
      tone.stop();
    },
    [tone],
  );

  // --- Lecture ------------------------------------------------------------
  const playMorse = (morse: string) => {
    clearTimers();
    updateCode('');
    void player.play(morse, { onCode: updateCode });
  };

  const onPressLetter = useCallback(
    (letter: string) => {
      setMessage((m) => m + letter);
      clearTimers();
      void player.play(textToMorse(letter), { onCode: updateCode });
    },
    [player],
  );

  const backspace = () => {
    player.stop();
    clearTimers();
    updateCode('');
    setMessage((m) => m.slice(0, -1));
  };

  const clearAll = () => {
    player.stop();
    clearTimers();
    updateCode('');
    setMessage('');
  };

  const shownCode = code || externalCode;
  const litCodes = useMemo(() => new Set(prefixes(shownCode)), [shownCode]);
  const valid = isValidPrefix(code);
  const pending = code ? (valid ? decode(code).replace('?', '…') : '?') : '';
  const morse = textToMorse(message);

  return (
    <View style={styles.root}>
      <FadeIn delay={stagger(0)} style={styles.grow}>
        <View style={styles.boardArea} onLayout={(e) => setArea(e.nativeEvent.layout)}>
          {area && (
            <View style={boardSize(area)}>
              <MorseBoard
                litCodes={litCodes}
                transmitting={pressing}
                onPressLetter={onPressLetter}
                onPressIndicator={onOpenTable}
              />
            </View>
          )}
        </View>
      </FadeIn>

      <FadeIn delay={stagger(1)}>
        <View style={styles.panel}>
          <View style={styles.panelHead}>
            <Text style={styles.label}>{t.message}</Text>
            <View style={styles.headRight}>
              {code !== '' && (
                <View style={styles.live}>
                  <MorseGlyph code={code} size={7} />
                  <Text style={[styles.liveLetter, !valid && styles.invalid]}>{pending}</Text>
                </View>
              )}
              {(['backspace-outline', 'trash-outline'] as const).map((icon) => (
                <PressableScale
                  key={icon}
                  scaleTo={0.85}
                  onPress={icon === 'trash-outline' ? clearAll : backspace}
                  disabled={!message}
                  accessibilityRole="button"
                  accessibilityLabel={icon === 'trash-outline' ? t.clear : t.backspace}
                  style={[styles.mini, !message && styles.miniDisabled]}
                >
                  <Ionicons name={icon} size={15} color={c.textMuted} />
                </PressableScale>
              ))}
            </View>
          </View>
          <View style={styles.messageBox}>
            {message ? (
              <>
                <Text style={styles.message} numberOfLines={1}>
                  {message}
                </Text>
                <Text style={styles.morse} numberOfLines={1}>
                  {morse}
                </Text>
              </>
            ) : (
              <Text style={styles.hint} numberOfLines={2}>
                {t.keyerHint}
              </Text>
            )}
          </View>
          <View style={styles.row}>
            <Button
              compact
              flex
              icon={player.playing ? 'stop' : 'play'}
              label={player.playing ? t.stop : t.play}
              onPress={() => (player.playing ? player.stop() : playMorse(morse))}
              disabled={!player.playing && morse === ''}
              variant="primary"
            />
            <CopyButton flex label={t.inputText} value={message.trim()} />
            <CopyButton flex label={t.inputMorse} value={morse} />
          </View>
        </View>
      </FadeIn>

      {/* Bouton d emission, fixe en bas */}
      <FadeIn delay={stagger(2)}>
        <View style={styles.keyDock}>
          <PressableScale
            scaleTo={0.97}
            onPressIn={keyDown}
            onPressOut={keyUp}
            style={[styles.key, pressing && styles.keyPressed]}
            accessibilityRole="button"
            accessibilityLabel={t.keyHold}
          >
            <View style={[styles.keyDot, pressing && styles.keyDotPressed]}>
              <Ionicons name="radio" size={22} color={pressing ? c.onAccent : c.accent} />
            </View>
            <Text style={styles.keyLabel} numberOfLines={2}>
              {t.keyHold}
            </Text>
          </PressableScale>
          <PressableScale
            scaleTo={0.9}
            onPress={onToggleMute}
            style={[styles.mute, muted && styles.muteOff]}
            accessibilityRole="switch"
            accessibilityState={{ checked: !muted }}
            accessibilityLabel={muted ? t.soundOff : t.soundOn}
          >
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={24} color={muted ? c.textFaint : c.text} />
          </PressableScale>
        </View>
      </FadeIn>
    </View>
  );
}

// Plus grand panneau qui tient dans la zone, sans deformer l image.
function boardSize(area: LayoutRectangle) {
  const width = Math.min(area.width, (area.height * BOARD_W) / BOARD_H);
  return { width, height: (width * BOARD_H) / BOARD_W };
}

const useStyles = createStyles((c) => ({
  root: { flex: 1 },
  grow: { flex: 1, minHeight: 0 },
  boardArea: {
    flex: 1,
    minHeight: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  panel: {
    marginHorizontal: 16,
    marginVertical: 10,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 28 },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mini: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceRaised,
  },
  miniDisabled: { opacity: 0.35 },
  label: {
    color: c.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontFamily: font,
  },
  messageBox: { height: 46, justifyContent: 'center' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 4 },
  liveLetter: { color: c.text, fontSize: 16, fontWeight: '700', fontFamily: font },
  invalid: { color: c.accent },
  message: { color: c.text, fontSize: 20, fontWeight: '600', letterSpacing: 1.5, fontFamily: font },
  morse: { color: c.textMuted, fontSize: 12.5, marginTop: 2, fontFamily: mono },
  hint: { color: c.textFaint, fontSize: 14, fontFamily: font, lineHeight: 19 },
  row: { flexDirection: 'row', gap: 6, marginTop: 8 },
  keyDock: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: c.bg,
  },
  key: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 64,
    paddingHorizontal: 12,
    borderRadius: radius.xl,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.borderStrong,
    // Ombre douce sur iOS et web, elevation sur Android
    shadowColor: c.shadow,
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    userSelect: 'none',
  },
  keyPressed: { backgroundColor: c.accentSoft, borderColor: c.accent },
  keyDot: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyDotPressed: { backgroundColor: c.accent },
  keyLabel: { flex: 1, color: c.text, fontSize: 15, lineHeight: 20, fontWeight: '700', fontFamily: font },
  mute: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  muteOff: { backgroundColor: c.surfaceHover, borderStyle: 'dashed' },
}));
