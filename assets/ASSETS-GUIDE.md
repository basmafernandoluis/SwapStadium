# Guide des Assets SwapStadium

## 1. Logo Principal
**Fichier requis** : `swapstadium-logo.png`
**Emplacement** : `/assets/images/swapstadium-logo.png`
**Taille recommandée** : 512x512px
**Format** : PNG avec transparence

## 2. Icônes d'Application

### Android
**Fichier** : `adaptive-icon.png`
**Emplacement** : `/assets/adaptive-icon.png`
**Taille** : 1024x1024px

### iOS
**Fichier** : `icon.png`  
**Emplacement** : `/assets/icon.png`
**Taille** : 1024x1024px

### Web
**Fichier** : `favicon.png`
**Emplacement** : `/assets/favicon.png`
**Taille** : 256x256px

## 3. Écran de Démarrage (Splash)
**Fichier** : `splash-icon.png`
**Emplacement** : `/assets/splash-icon.png`  
**Taille** : 1024x1024px
**Fond** : Blanc (#FFFFFF)

## 4. Instructions de Remplacement

### Pour remplacer le logo temporaire :
1. Sauvegardez votre image comme `swapstadium-logo.png`
2. Placez-la dans `/assets/images/`
3. Dans `SwapStadiumLogo.tsx`, changez `useCustomImage = false` à `useCustomImage = true`

### Pour les icônes d'application :
1. Redimensionnez votre logo aux tailles requises
2. Remplacez les fichiers dans `/assets/`
3. Reconstruisez l'application avec `npx expo prebuild`

## 5. Couleurs du Thème
- **Primaire** : #6B9BD2 (Bleu SwapStadium)
- **Fond** : #FFFFFF (Blanc)
- **Secondaire** : #F5F7FA (Gris clair)