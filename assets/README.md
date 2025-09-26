# 🎨 SwapStadium Assets Generator

Ce dossier contient tous les assets visuels de l'application SwapStadium.

## 📁 Structure

```
assets/
├── brand/          # Logos et identité visuelle
│   ├── logo.svg    # Logo principal vectoriel
│   └── logo-*.png  # Logos générés
├── icons/          # Icônes d'application
│   └── app-icon.svg # Icône vectorielle
├── splash/         # Écrans de démarrage
│   └── splash-screen.svg
└── generate-assets.js # Script de génération
```

## 🚀 Génération des Assets

### 1. Installation des dépendances
```bash
cd assets
npm run install-deps
```

### 2. Génération de tous les assets
```bash
npm run generate
```

### 3. Vérification
Les assets seront générés dans le dossier parent avec les tailles appropriées :
- `icon.png` (1024x1024) - Icône principale Expo
- `adaptive-icon.png` (1024x1024) - Android adaptive icon
- `splash-icon.png` (512x512) - Image splash screen
- `favicon.png` (32x32) - Favicon web
- Tous les formats Android (mipmap-*)
- Tous les formats iOS (Icon-App-*)

## 🎯 Assets Générés

### Icônes d'Application
- **1024x1024** : Store listings, Expo icon
- **192x192** : Android XXXHDPI
- **144x144** : Android XXHDPI
- **96x96** : Android XHDPI
- **72x72** : Android HDPI
- **48x48** : Android MDPI

### iOS Icons
- Toutes les tailles requises pour App Store
- Support iPad et iPhone
- Icônes de notification et paramètres

### Branding
- Logo vectoriel SVG (redimensionnable)
- Versions PNG haute résolution
- Couleurs cohérentes avec l'identité

## 🎨 Design System

### Couleurs
- **Primaire** : #10b981 (Vert stade)
- **Secondaire** : #065f46 (Vert foncé)
- **Accent bleu** : #3b82f6 (Flèches)
- **Accent rouge** : #ef4444 (Flèches)
- **Background** : #f0fdf4 → #dcfce7 (Gradient)

### Typography
- **Titre** : Arial Bold
- **Sous-titre** : Arial Regular
- Lisibilité optimisée pour mobile

### Iconographie
- Style minimaliste et moderne
- Métaphore du stade de football
- Flèches d'échange bidirectionnelles
- Reconnaissance immédiate du concept

## 📱 Utilisation

Les assets générés sont automatiquement utilisés par Expo selon la configuration dans `app.json`. Aucune action supplémentaire requise après génération.