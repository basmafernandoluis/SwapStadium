# Instructions pour ajouter le logo SwapStadium

## Étape 1 : Sauvegarder votre image
Sauvegardez votre image de logo (celle avec le ballon, les flèches et le ticket) dans :
`c:\git\SwapStadium\assets\images\swapstadium-logo.png`

## Étape 2 : Format recommandé
- **Format** : PNG avec fond transparent
- **Taille** : 512x512 pixels (ou plus grande, elle sera redimensionnée automatiquement)
- **Nom** : `swapstadium-logo.png`

## Étape 3 : Utilisation dans l'application
Le logo est déjà configuré pour être utilisé dans :
- ✅ Écran de connexion (LoginScreen)
- ✅ En-tête de l'écran d'accueil (HomeScreen) 
- ✅ Composant réutilisable (SwapStadiumLogo)

## Étape 4 : Icônes d'application
Pour créer les icônes d'application iOS/Android :
1. Utilisez la même image
2. Créez les tailles suivantes :
   - `icon.png` (1024x1024) dans `/assets/`
   - `adaptive-icon.png` (1024x1024) dans `/assets/`
   - `favicon.png` (256x256) dans `/assets/`

## Code déjà implémenté
```tsx
import SwapStadiumLogo from '../components/SwapStadiumLogo';

// Utilisation :
<SwapStadiumLogo size={80} />
```