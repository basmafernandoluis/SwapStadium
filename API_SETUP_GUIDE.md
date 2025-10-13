# Guide de Configuration API Football

## 🎯 Objectif
Configurer une vraie clé API Football-Data.org pour obtenir des données officielles de matchs de football.

## 📋 Étapes de Configuration

### Étape 1: Création de Compte

1. **Visitez le site officiel** : [football-data.org](https://www.football-data.org/client/register)

2. **Créez votre compte**
   - Nom d'utilisateur
   - Email valide
   - Mot de passe sécurisé

3. **Confirmez votre email**

### Étape 2: Obtenir la Clé API

1. **Connectez-vous** à votre compte
2. **Accédez à la section API** dans votre dashboard
3. **Copiez votre clé API** (format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

### Étape 3: Configuration dans l'Application

1. **Ouvrez le fichier de configuration**
   ```
   src/config/apiConfig.ts
   ```

2. **Remplacez la clé API**
   ```typescript
   export const API_CONFIG = {
     FOOTBALL_DATA: {
       API_KEY: 'VOTRE_VRAIE_CLE_API_ICI', // Collez votre clé ici
       // ... reste de la configuration
     }
   };
   ```

3. **Sauvegardez le fichier**

## ✅ Test de Configuration

### Test Rapide
1. Lancez l'application : `npm start`
2. Allez dans "Ajouter un billet"
3. Cliquez sur "Sélectionner depuis l'API"
4. Si vous voyez les compétitions se charger → ✅ Configuration réussie
5. Si vous voyez "API non configurée" → ❌ Vérifiez votre clé

### Test Complet
```javascript
// Dans la console du navigateur ou debugger
import FootballApiService from '../services/footballApiService';

// Test de vérification de la clé
console.log('API configurée:', FootballApiService.isApiKeyConfigured());

// Test de récupération des compétitions
FootballApiService.getPopularCompetitions()
  .then(competitions => console.log('Compétitions:', competitions))
  .catch(error => console.error('Erreur:', error));
```

## 📊 Quotas et Limitations

### Plan Gratuit
- ✅ **10 requêtes/minute**
- ✅ **Principales ligues européennes**
- ✅ **Données en temps réel**
- ❌ Pas de données historiques complètes

### Plans Payants
- 🚀 **Plus de requêtes/minute**
- 🏆 **Plus de compétitions**
- 📈 **Données historiques**
- 💼 **Support prioritaire**

## 🔧 Dépannage

### Erreur "Clé API invalide"
```
Solution: Vérifiez que vous avez copié la clé complète sans espaces
```

### Erreur "Quota dépassé"
```
Solution: Attendez 1 minute ou upgradez votre plan
```

### Erreur "Réseau"
```
Solution: Vérifiez votre connexion internet
```

### Pas de matchs trouvés
```
Solution: 
- Vérifiez que la compétition est active
- Essayez une autre compétition
- Vérifiez la période de recherche
```

## 🛡️ Sécurité

### ⚠️ Important
- **Ne commitez jamais votre vraie clé API** dans Git
- Ajoutez `src/config/apiConfig.ts` à `.gitignore` si nécessaire
- Utilisez des variables d'environnement en production

### Configuration Production
```typescript
// Pour la production, utilisez les variables d'environnement
const API_KEY = process.env.EXPO_PUBLIC_FOOTBALL_API_KEY || 'YOUR_API_KEY_HERE';
```

## 📱 Fonctionnalités Disponibles

### Avec API Configurée
- ✅ Sélection de compétitions réelles
- ✅ Matchs à venir (60 prochains jours)
- ✅ Données officielles (équipes, stades, dates)
- ✅ Recherche par équipes
- ✅ Filtrage par compétition

### Sans API (Mode Fallback)
- ⚡ Compétitions de base pré-configurées
- 🧪 Matchs de test générés
- ✏️ Saisie manuelle toujours disponible
- 🔄 Basculement transparent

## 🎮 Compétitions Supportées

Avec votre clé API, vous aurez accès à :

### 🇪🇺 Ligues Européennes
- **Premier League** (Angleterre)
- **La Liga** (Espagne)  
- **Ligue 1** (France)
- **Serie A** (Italie)
- **Bundesliga** (Allemagne)

### 🏆 Compétitions Internationales
- **UEFA Champions League**
- **UEFA Europa League**
- **Coupe du Monde FIFA**
- **Championnat d'Europe UEFA**

### 🌍 Autres Ligues
- **Eredivisie** (Pays-Bas)
- **Primeira Liga** (Portugal)
- **Championship** (Angleterre D2)
- Et bien d'autres...

## 🚀 Prochaines Étapes

Une fois configurée, votre API vous permettra :

1. **Expérience Utilisateur Améliorée**
   - Données précises et à jour
   - Pas de saisie manuelle d'erreurs
   - Interface plus fluide

2. **Fonctionnalités Avancées**
   - Notifications de nouveaux matchs
   - Recommandations personnalisées
   - Statistiques d'équipes

3. **Intégrations Futures**
   - Calendrier de matchs
   - Alertes de résultats
   - Analyses prédictives

---

**💡 Astuce** : Commencez avec le plan gratuit pour tester, puis upgradez si vous avez besoin de plus de requêtes !

**🆘 Besoin d'aide ?** Consultez la [documentation officielle](https://www.football-data.org/documentation/quickstart) de Football-Data.org