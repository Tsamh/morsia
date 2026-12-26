// Onglet Labo IA : trois facons de faire entrer du morse dans l app.
// Tout tourne sur l appareil, gratuitement et sans serveur :
// - Scanner : lecture des points et traits sur une photo (src/scan) ;
// - Ecouter : decodage d un signal sonore capte au micro (src/listen) ;
// - Parler : reconnaissance vocale du systeme, puis traduction en morse.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, ScrollView, Text, View } from 'react-native';

import { Strings, useLang } from './i18n';
import { MorseAudioDecoder } from './listen/decoder';
import { useMic } from './listen/mic';
import { textToMorse } from './morse';
import { FadeIn, stagger } from './motion';
import { PressableScale } from './PressableScale';
import type { ScanResult } from './scan/detector';
import { pickAndScan } from './scan/scanImage';
import { useSpeech } from './speech';
import { createStyles, font, mono, radius, useTheme } from './theme';
import { Button, CopyButton, IconName, MorseGlyph } from './ui';
import type { useMorsePlayer } from './useMorsePlayer';

type Player = ReturnType<typeof useMorsePlayer>;
type Key = 'scan' | 'listen' | 'speak';
type CardProps = { player: Player; active: boolean; onActivate: () => void };

export default function LabScreen({ player }: { player: Player }) {
  const styles = useStyles();
  const { t } = useLang();
  // Une seule fonction a la fois : demarrer l une arrete les autres.
  const [active, setActive] = useState<Key | null>(null);
  const activate = (k: Key) => () => {
    player.stop();
    setActive(k);
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <FadeIn delay={stagger(0)}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>{t.labTitle}</Text>
          <Text style={styles.heroSub}>{t.labSubtitle}</Text>
        </View>
      </FadeIn>
      <FadeIn delay={stagger(1, 90)}>
        <ScanCard player={player} active={active === 'scan'} onActivate={activate('scan')} />
      </FadeIn>
      <FadeIn delay={stagger(2, 90)}>
        <ListenCard player={player} active={active === 'listen'} onActivate={activate('listen')} />
      </FadeIn>
      <FadeIn delay={stagger(3, 90)}>
        <SpeakCard player={player} active={active === 'speak'} onActivate={activate('speak')} />
      </FadeIn>
    </ScrollView>
  );
}

// --- Scanner ------------------------------------------------------------------

function ScanCard({ player, onActivate }: CardProps) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (source: 'camera' | 'gallery') => {
    onActivate();
    setError(null);
    setBusy(true);
    try {
      const out = await pickAndScan(source);
      if (!out) return; // annule
      if ('error' in out) return setError(t.errPermission);
      setUri(out.uri);
      setResult(out.result);
    } catch {
      setError(t.errFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card icon="scan-outline" title={t.scanTitle} desc={t.scanDesc}>
      <View style={styles.preview}>
        {uri ? (
          <Image source={{ uri }} style={styles.photo} resizeMode="contain" />
        ) : (
          <View style={styles.viewfinder}>
            {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
              <View key={k} style={[styles.corner, styles[k]]} />
            ))}
            <MorseGlyph code="... --- ..." size={7} />
          </View>
        )}
        {busy && (
          <View style={styles.busy}>
            <ActivityIndicator color={c.ai} />
          </View>
        )}
      </View>

      <View style={styles.actionRow}>
        <Action icon="camera-outline" label={busy ? t.scanBusy : t.scanAction} onPress={() => void run('camera')} disabled={busy} />
        <PressableScale
          onPress={() => void run('gallery')}
          disabled={busy}
          style={({ hovered }) => [styles.gallery, hovered && styles.actionHover]}
          accessibilityRole="button"
          accessibilityLabel={t.openGallery}
        >
          <Ionicons name="images-outline" size={18} color={c.text} />
        </PressableScale>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
      {result && !busy && (result.marks === 0 ? <Text style={styles.hint}>{t.scanNothing}</Text> : <Output text={result.text} morse={result.morse} player={player} />)}
    </Card>
  );
}

// --- Ecouter ------------------------------------------------------------------

const BARS = 17;
const IDLE_WAVE = [6, 10, 6, 0, 6, 22, 22, 22, 6, 0, 6, 10, 6, 0, 6, 22, 6];

function ListenCard({ player, active, onActivate }: CardProps) {
  const styles = useStyles();
  const { t } = useLang();
  const mic = useMic();
  const [listening, setListening] = useState(false);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const [decoded, setDecoded] = useState({ morse: '', text: '' });
  const [error, setError] = useState<string | null>(null);
  const decoder = useRef<MorseAudioDecoder | null>(null);

  const stop = () => {
    void mic.stop();
    setListening(false);
  };

  // Une autre fonction a pris la main, ou l onglet se ferme : on coupe le micro.
  useEffect(() => {
    if (!active && listening) stop();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void mic.stop(), [mic]);

  const start = async () => {
    onActivate();
    setError(null);
    setDecoded({ morse: '', text: '' });
    decoder.current = null;
    const res = await mic.start((samples, rate) => {
      // Le decodeur est cree au premier paquet, quand la frequence est connue.
      decoder.current ??= new MorseAudioDecoder(rate, (u) => {
        setDecoded((d) => (d.morse === u.morse ? d : { morse: u.morse, text: u.text }));
        setLevels((l) => [...l.slice(1), u.tone ? Math.max(0.55, u.level) : u.level * 0.5]);
      });
      decoder.current.push(samples);
    });
    if (res === 'ok') setListening(true);
    else setError(res === 'permission' ? t.errPermission : unavailableText(t));
  };

  return (
    <Card icon="ear-outline" title={t.listenTitle} desc={t.listenDesc}>
      <View style={styles.preview}>
        <View style={styles.wave}>
          {(listening ? levels : IDLE_WAVE.map((h) => h / 22)).map((v, i) => (
            <View key={i} style={[styles.bar, { height: 4 + v * 36, opacity: v > 0.05 ? 0.9 : 0.25 }]} />
          ))}
        </View>
      </View>

      <View style={styles.actionRow}>
        <Action
          icon={listening ? 'stop-circle-outline' : 'ear-outline'}
          label={listening ? t.listenStop : t.listenAction}
          onPress={() => (listening ? stop() : void start())}
          live={listening}
        />
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
      {listening && !decoded.morse && <Text style={styles.hint}>{t.listenHint}</Text>}
      {decoded.morse !== '' && <Output text={decoded.text} morse={decoded.morse} player={player} />}
    </Card>
  );
}

// --- Parler -------------------------------------------------------------------

function SpeakCard({ player, active, onActivate }: CardProps) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const { t, lang } = useLang();
  const speech = useSpeech(lang);
  const morse = textToMorse(speech.text);

  useEffect(() => {
    if (!active && speech.listening) speech.stop();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const error =
    speech.error === 'permission'
      ? t.errPermission
      : speech.error === 'unavailable'
        ? unavailableText(t)
        : speech.error
          ? t.errFailed
          : null;

  return (
    <Card icon="mic-outline" title={t.speakTitle} desc={t.speakDesc}>
      <View style={styles.preview}>
        {speech.text ? (
          <Text style={styles.transcript} numberOfLines={3}>
            « {speech.text} »
          </Text>
        ) : (
          <View style={styles.speak}>
            <Text style={styles.quote}>« SOS »</Text>
            <Ionicons name="arrow-forward" size={16} color={c.textFaint} />
            <MorseGlyph code="...---..." size={7} />
          </View>
        )}
      </View>

      <View style={styles.actionRow}>
        <Action
          icon={speech.listening ? 'stop-circle-outline' : 'mic-outline'}
          label={speech.listening ? t.speakStop : t.speakAction}
          onPress={() => {
            if (speech.listening) return speech.stop();
            onActivate();
            void speech.start();
          }}
          live={speech.listening}
        />
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
      {speech.listening && !speech.text && <Text style={styles.hint}>{t.speakHint}</Text>}
      {morse !== '' && <Output text={speech.text} morse={morse} player={player} />}
    </Card>
  );
}

// --- Elements communs ----------------------------------------------------------

function unavailableText(t: Strings) {
  return Platform.OS === 'web' ? t.errBrowser : t.errNeedsBuild;
}

function Card({ icon, title, desc, children }: { icon: IconName; title: string; desc: string; children: React.ReactNode }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={styles.icon}>
          <Ionicons name={icon} size={22} color={c.ai} />
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.desc}>{desc}</Text>
      {children}
    </View>
  );
}

function Action({ icon, label, onPress, disabled, live }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; live?: boolean }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      style={({ hovered }) => [styles.action, hovered && styles.actionHover, live && styles.actionLive]}
      accessibilityRole="button"
    >
      <Ionicons name={icon} size={17} color={live ? c.onAccent : c.text} />
      <Text style={[styles.actionText, live && styles.actionTextLive]}>{label}</Text>
    </PressableScale>
  );
}

// Resultat : texte, morse, et les memes actions que l onglet Traduire.
function Output({ text, morse, player }: { text: string; morse: string; player: Player }) {
  const styles = useStyles();
  const { t } = useLang();
  return (
    <FadeIn from={8} duration={300} style={styles.output}>
      <Text style={styles.outText} numberOfLines={3}>
        {text}
      </Text>
      <Text style={styles.outMorse} numberOfLines={3}>
        {morse}
      </Text>
      <View style={styles.outRow}>
        <Button
          compact
          flex
          variant="primary"
          icon={player.playing ? 'stop' : 'play'}
          label={player.playing ? t.stop : t.play}
          onPress={() => (player.playing ? player.stop() : void player.play(morse))}
        />
        <CopyButton flex label={t.inputMorse} value={morse} />
        <CopyButton flex label={t.inputText} value={text} />
      </View>
    </FadeIn>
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
  title: { flex: 1, color: c.text, fontSize: 17, fontWeight: '700', fontFamily: font },
  desc: { color: c.textMuted, fontSize: 14.5, lineHeight: 21, marginTop: 10, fontFamily: font },
  preview: {
    marginTop: 14,
    minHeight: 84,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.borderStrong,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: { width: '100%', height: 150 },
  busy: {
    ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.bg,
    opacity: 0.85,
  },
  viewfinder: { width: 170, height: 56, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 16, height: 16, borderColor: c.ai },
  tl: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 6 },
  tr: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 6 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 6 },
  br: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 6 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 48 },
  bar: { width: 5, borderRadius: 3, backgroundColor: c.ai },
  speak: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  quote: { color: c.textMuted, fontSize: 16, fontWeight: '600', fontFamily: font },
  transcript: { color: c.text, fontSize: 16, lineHeight: 22, padding: 14, textAlign: 'center', fontFamily: font },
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
  actionLive: { backgroundColor: c.accent, borderColor: c.accent },
  actionText: { color: c.text, fontSize: 14, fontWeight: '600', fontFamily: font },
  actionTextLive: { color: c.onAccent },
  hint: { color: c.textMuted, fontSize: 13.5, marginTop: 10, textAlign: 'center', lineHeight: 19, fontFamily: font },
  error: { color: c.accent, fontSize: 13.5, marginTop: 10, textAlign: 'center', lineHeight: 19, fontFamily: font },
  output: {
    marginTop: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
    gap: 6,
  },
  outText: { color: c.text, fontSize: 18, fontWeight: '700', letterSpacing: 0.5, fontFamily: font },
  outMorse: { color: c.textMuted, fontSize: 13, lineHeight: 19, fontFamily: mono },
  outRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
}));
