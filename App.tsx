import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Linking, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import AlphabetSheet from './src/AlphabetSheet';
import KeyerScreen from './src/KeyerScreen';
import LabScreen from './src/LabScreen';
import TranslateScreen from './src/TranslateScreen';
import { Lang, LangProvider, useLang } from './src/i18n';
import { ThemeProvider, createStyles, font, useTheme } from './src/theme';
import { useTone } from './src/tone';
import { IconName, Segmented } from './src/ui';
import { useMorsePlayer } from './src/useMorsePlayer';
import { PressableScale } from './src/PressableScale';
import { EASE_OUT, FadeIn, NATIVE } from './src/motion';
import { useUpdate } from './src/update';

type Tab = 'keyer' | 'translate' | 'lab';

const PILL_W = 56; // largeur de la pastille de l onglet actif

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LangProvider>
          <Shell />
        </LangProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const styles = useStyles();
  const { colors: c, mode, toggle } = useTheme();
  const { t, lang, setLang } = useLang();
  const rawTone = useTone();
  const [muted, setMuted] = useState(false); // son actif par defaut
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  // Tonalite filtree : quand le son est coupe, start ne fait rien.
  const tone = useMemo(() => ({ start: () => !mutedRef.current && rawTone.start(), stop: rawTone.stop }), [rawTone]);
  const player = useMorsePlayer(tone);
  const toggleMute = () => {
    if (!muted) rawTone.stop();
    setMuted((m) => !m);
  };
  const { update, dismiss } = useUpdate();
  const [tab, setTab] = useState<Tab>('keyer');
  const [tableOpen, setTableOpen] = useState(false);
  const [tableCode, setTableCode] = useState(''); // allume le panneau pendant la lecture

  const tabs: { key: Tab; label: string; icon: IconName; iconActive: IconName }[] = [
    { key: 'translate', label: t.tabTranslate, icon: 'language-outline', iconActive: 'language' },
    { key: 'keyer', label: t.tabKeyer, icon: 'radio-outline', iconActive: 'radio' },
    { key: 'lab', label: t.tabLab, icon: 'sparkles-outline', iconActive: 'sparkles' },
  ];

  // Sens du changement d onglet : le contenu arrive du cote de l onglet choisi.
  const order: Tab[] = tabs.map((x) => x.key);
  const index = order.indexOf(tab);
  const [dir, setDir] = useState(0);
  const changeTab = (k: Tab) => {
    if (k === tab) return;
    player.stop();
    setDir(Math.sign(order.indexOf(k) - index));
    setTab(k);
  };

  // Pastille de la barre d onglets : elle glisse vers l onglet actif.
  const [tabbarW, setTabbarW] = useState(0);
  const slide = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: index, useNativeDriver: NATIVE, speed: 14, bounciness: 7 }).start();
  }, [index, slide]);
  const tabW = tabbarW / tabs.length;
  const pillX = slide.interpolate({
    inputRange: [0, tabs.length - 1],
    outputRange: [(tabW - PILL_W) / 2, (tabs.length - 1) * tabW + (tabW - PILL_W) / 2],
  });

  // Changement de langue : le contenu s estompe brievement puis revient.
  const langFade = useRef(new Animated.Value(1)).current;
  const firstLang = useRef(true);
  useEffect(() => {
    if (firstLang.current) {
      firstLang.current = false;
      return;
    }
    langFade.setValue(0.25);
    Animated.timing(langFade, { toValue: 1, duration: 380, easing: EASE_OUT, useNativeDriver: NATIVE }).start();
  }, [lang, langFade]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
      <View style={styles.frame}>
        {/* En tete */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <View style={styles.logoDot} />
              <View style={styles.logoDash} />
            </View>
            <Text style={styles.brandText}>{t.appName}</Text>
          </View>
          <View style={styles.headerRight}>
            <PressableScale onPress={() => setTableOpen(true)} style={styles.iconBtn} accessibilityLabel={t.tableTitle}>
              <Ionicons name="grid-outline" size={18} color={c.text} />
            </PressableScale>
            <PressableScale
              onPress={toggle}
              style={styles.iconBtn}
              accessibilityLabel={mode === 'light' ? t.darkMode : t.lightMode}
            >
              <Ionicons name={mode === 'light' ? 'moon-outline' : 'sunny-outline'} size={18} color={c.text} />
            </PressableScale>
            <Segmented<Lang>
              small
              value={lang}
              onChange={setLang}
              options={[
                { value: 'fr', label: 'FR' },
                { value: 'en', label: 'EN' },
              ]}
            />
          </View>
        </View>

        {/* Nouvelle version publiee sur GitHub (Android) */}
        {update && (
          <FadeIn from={-8} style={styles.update}>
            <Ionicons name="cloud-download-outline" size={18} color={c.text} />
            <Text style={styles.updateText} numberOfLines={1}>
              {t.updateAvailable}
            </Text>
            <PressableScale onPress={dismiss} style={styles.updateLater}>
              <Text style={styles.updateLaterText}>{t.dismiss}</Text>
            </PressableScale>
            <PressableScale onPress={() => void Linking.openURL(update.apkUrl)} style={styles.updateBtn}>
              <Text style={styles.updateBtnText}>{t.updateInstall}</Text>
            </PressableScale>
          </FadeIn>
        )}

        {/* Contenu */}
        <Animated.View style={[styles.content, { opacity: langFade }]}>
          <FadeIn key={tab} style={styles.content} from={0} fromX={dir * 36} duration={380}>
            {tab === 'keyer' && (
              <KeyerScreen
                tone={tone}
                player={player}
                onOpenTable={() => setTableOpen(true)}
                externalCode={tableCode}
                muted={muted}
                onToggleMute={toggleMute}
              />
            )}
            {tab === 'translate' && <TranslateScreen player={player} />}
            {tab === 'lab' && <LabScreen player={player} />}
          </FadeIn>
        </Animated.View>

        {/* Barre d onglets */}
        <View style={styles.tabbar} onLayout={(e) => setTabbarW(e.nativeEvent.layout.width)}>
          {tabbarW > 0 && <Animated.View style={[styles.tabIndicator, { transform: [{ translateX: pillX }] }]} />}
          {tabs.map((tb) => {
            const active = tb.key === tab;
            return (
              <PressableScale
                key={tb.key}
                scaleTo={0.9}
                onPress={() => changeTab(tb.key)}
                style={styles.tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <View style={styles.tabPill}>
                  <Ionicons name={active ? tb.iconActive : tb.icon} size={20} color={active ? c.text : c.textMuted} />
                </View>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tb.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      </View>

      <AlphabetSheet
        visible={tableOpen}
        onClose={() => {
          player.stop();
          setTableCode('');
          setTableOpen(false);
        }}
        onPlay={(code) => void player.play(code, { onCode: setTableCode })}
      />
    </SafeAreaView>
  );
}

const useStyles = createStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.bg },
  frame: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: {
    height: 60,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  logoDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.dot },
  logoDash: { width: 13, height: 7, borderRadius: 2, backgroundColor: c.accent },
  brandText: { color: c.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.4, fontFamily: font },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  update: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingLeft: 14,
    paddingRight: 6,
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.border,
  },
  updateText: { flex: 1, color: c.text, fontSize: 14, fontWeight: '600', fontFamily: font },
  updateLater: { paddingHorizontal: 10, height: 34, justifyContent: 'center' },
  updateLaterText: { color: c.textMuted, fontSize: 13.5, fontWeight: '600', fontFamily: font },
  updateBtn: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    backgroundColor: c.accent,
  },
  updateBtnText: { color: c.onAccent, fontSize: 13.5, fontWeight: '700', fontFamily: font },
  content: { flex: 1 },
  tabbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.surface,
    paddingTop: 8,
    paddingBottom: 6,
  },
  tab: { flex: 1, alignItems: 'center', gap: 4 },
  tabPill: { width: PILL_W, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabIndicator: {
    position: 'absolute',
    top: 8,
    left: 0,
    width: PILL_W,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.surfaceHover,
  },
  tabText: { color: c.textMuted, fontSize: 12, fontWeight: '600', fontFamily: font },
  tabTextActive: { color: c.text },
}));
