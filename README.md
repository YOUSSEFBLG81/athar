# Athar Café (أثر كافيه) — Web, PWA & Android APK

Application de gestion **Athar Café** (Admin, Barista, Client) avec QR codes, fidélité, abonnements, notifications et suivi des achats/ventes.

## Générer l'APK Android automatiquement via GitHub Actions

1. Poussez ce projet sur **GitHub** (bouton GitHub dans AI Studio).
2. Ouvrez l'onglet **Actions** dans votre dépôt GitHub.
3. Le workflow **Build Athar Café Android APK** démarre automatiquement (vous pouvez aussi le lancer manuellement via **Run workflow**).
4. Une fois terminé (coche verte), cliquez sur le run puis téléchargez l'artefact **`athar-cafe-apk`**.
5. Décompressez le fichier zip pour récupérer **`athar-cafe-debug.apk`** et installez-le sur votre téléphone Android.

## Codes PIN par défaut
- **Admin** : `1234`
- **Barista** : `2026`

## Compiler localement (optionnel)

Prérequis : Node.js `>= 24`, Java `21`, Android Studio / Android SDK.

```bash
npm install
npm run build
npm run cap:add:android
bash scripts/apply-android-icons.sh
npm run cap:sync
npm run cap:open:android
```

Dans Android Studio : **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
