# MorsIA

Application Expo / React Native pour apprendre, émettre et traduire le code morse. Son nom joint **Morse** et **IA**. Interface en français et en anglais, thème clair par défaut avec un thème sombre au choix (bouton lune / soleil).

## Installer sur Android

1. Sur le téléphone, ouvrir la page [Releases](https://github.com/Tsamh/morsia/releases/latest) et télécharger le fichier `.apk`.
2. L'ouvrir, puis autoriser l'installation depuis le navigateur si Android le demande.

**Mises à jour :** chaque modification poussée sur `main` déclenche la compilation d'un nouvel APK, publié automatiquement dans les Releases. Au lancement, l'application compare son numéro de build à la dernière Release et affiche un bandeau « Nouvelle version disponible » : un appui sur « Installer » télécharge la mise à jour, qui s'installe par-dessus l'ancienne version en gardant les données.

## Fonctionnalités

**Émetteur**
- Le panneau reprend l'arbre de décodage du morse : l'arbre de décodage s'allume au fil de la saisie, les points en vert et les traits en rouge.
- Bouton du bas : appui court pour un point, appui long (200 ms ou plus) pour un trait, avec le son. Dans le navigateur, la barre d'espace fait la même chose.
- La lettre est validée après 650 ms de silence, et un espace est ajouté après 1,6 s.
- Toucher une lettre du panneau la joue et l'ajoute au message.
- Le **voyant rouge** du panneau (ou l'icône grille de l'en-tête) ouvre le tableau alphabétique : lettres, chiffres et ponctuation, chacun jouable.
- Jouer, copier le texte, copier le morse, effacer.

**Traduire**
- Texte vers morse, ou morse vers texte. Les accents français sont gérés.
- La lettre en cours de lecture est surlignée.
- Copie du texte et du morse.

**Labo IA** (emplacements, pas encore fonctionnels)
- Scanner une image contenant du morse avec la caméra.
- Écouter un son morse et écrire ce qui est entendu.
- Parler et traduire directement en morse.

## Commandes

```
npm install
npm run web          # navigateur, port 8082, accessible sur le réseau local
npm start            # QR code pour Expo Go
npm test             # tests de la logique morse
npm run typecheck
node scripts/generate-icons.mjs  # régénère les icônes
node scripts/generate-tone.mjs   # régénère assets/tone.wav (son sur téléphone)
```

## Structure

| Fichier | Rôle |
|---|---|
| `App.tsx` | en-tête, langue, barre d'onglets, tableau |
| `src/morse.ts` | table morse, traduction, chemins dans l'arbre (logique pure, testée) |
| `src/MorseBoard.tsx` | le panneau dessiné en SVG |
| `src/KeyerScreen.tsx` | onglet Émetteur |
| `src/TranslateScreen.tsx` | onglet Traduire |
| `src/LabScreen.tsx` | onglet Labo IA |
| `src/AlphabetSheet.tsx` | tableau alphabétique |
| `src/i18n.tsx` | textes français et anglais |
| `src/theme.tsx`, `src/ui.tsx` | thèmes clair et sombre, composants communs |
| `src/useMorsePlayer.ts` | lecture sonore d'une chaîne morse |
| `src/tone.web.ts`, `src/tone.ts` | son navigateur (Web Audio) et téléphone (expo-audio) |
| `src/update.ts` | détection des nouvelles versions publiées sur GitHub |
| `.github/workflows/build.yml` | compilation, signature et publication de l'APK à chaque push |
| `plugins/with-release-signing.js` | signature de l'APK avec la clé de release |

## Compilation automatique

Le workflow GitHub Actions vérifie les types, lance les tests, génère le projet Android, compile l'APK, le signe et le publie en Release. Il a besoin de quatre secrets : `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` et `ANDROID_KEY_PASSWORD`. La clé ne doit jamais être versionnée : sans elle, les mises à jour ne pourraient plus s'installer par-dessus la version existante.
