// Configuration pour les APIs externes
export const API_CONFIG = {
  // Football Data API
  FOOTBALL_DATA: {
    BASE_URL: 'https://api.football-data.org/v4',
    // Votre clé API de football-data.org
    API_KEY: '79ec2a4d1fb949ea8dd86fab108b48c1', // Clé API configurée
    
    // ID des compétitions populaires
    POPULAR_COMPETITIONS: {
      PREMIER_LEAGUE: 2021,
      LA_LIGA: 2014,
      LIGUE_1: 2015,
      SERIE_A: 2019,
      BUNDESLIGA: 2002,
      CHAMPIONS_LEAGUE: 2001,
      EUROPA_LEAGUE: 2018,
      WORLD_CUP: 2000,
      EURO: 2018,
      NATIONS_LEAGUE: 2001,
    },

    // Options par défaut pour les requêtes
    DEFAULT_OPTIONS: {
      UPCOMING_DAYS: 60, // Récupérer les matchs des 60 prochains jours
      MAX_RESULTS: 100,  // Maximum de résultats par requête
    }
  },

  // Configuration pour les données de fallback (quand l'API n'est pas disponible)
  FALLBACK_DATA: {
    ENABLED: true,
    COMPETITIONS: [
      {
        id: 2015,
        name: 'Ligue 1',
        code: 'FL1',
        type: 'LEAGUE',
        area: { id: 2081, name: 'France', code: 'FRA' }
      },
      {
        id: 2021,
        name: 'Premier League',
        code: 'PL',
        type: 'LEAGUE',
        area: { id: 2072, name: 'England', code: 'ENG' }
      },
      {
        id: 2014,
        name: 'La Liga',
        code: 'PD',
        type: 'LEAGUE',
        area: { id: 2224, name: 'Spain', code: 'ESP' }
      },
      {
        id: 2001,
        name: 'UEFA Champions League',
        code: 'CL',
        type: 'CUP',
        area: { id: 2077, name: 'Europe', code: 'EUR' }
      },
    ],
    TEAMS: {
      LIGUE_1: [
        { id: 524, name: 'Paris Saint-Germain', shortName: 'PSG', venue: 'Parc des Princes' },
        { id: 516, name: 'Olympique de Marseille', shortName: 'Marseille', venue: 'Stade Vélodrome' },
        { id: 523, name: 'Olympique Lyonnais', shortName: 'Lyon', venue: 'Groupama Stadium' },
        { id: 548, name: 'AS Monaco', shortName: 'Monaco', venue: 'Stade Louis II' },
        { id: 521, name: 'LOSC Lille', shortName: 'Lille', venue: 'Stade Pierre-Mauroy' },
        { id: 522, name: 'OGC Nice', shortName: 'Nice', venue: 'Allianz Riviera' },
      ]
    }
  },

  // Messages d'erreur personnalisés
  ERROR_MESSAGES: {
    API_KEY_MISSING: 'Clé API manquante. Configurez votre clé dans src/config/apiConfig.ts',
    API_QUOTA_EXCEEDED: 'Quota API dépassé. Veuillez attendre ou upgrader votre plan.',
    NETWORK_ERROR: 'Erreur de connexion. Vérifiez votre connexion internet.',
    INVALID_RESPONSE: 'Réponse API invalide. Veuillez réessayer.',
    COMPETITION_NOT_FOUND: 'Compétition non trouvée.',
    NO_MATCHES_FOUND: 'Aucun match trouvé pour cette période.',
  }
};

// Type pour la configuration
export type ApiConfig = typeof API_CONFIG;

// Fonction utilitaire pour vérifier si l'API est configurée
export const isApiConfigured = (): boolean => {
  return API_CONFIG.FOOTBALL_DATA.API_KEY !== 'YOUR_API_KEY_HERE' && 
         API_CONFIG.FOOTBALL_DATA.API_KEY.length > 0;
};

// Fonction pour obtenir l'URL complète d'un endpoint
export const getApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.FOOTBALL_DATA.BASE_URL}${endpoint}`;
};

// Headers par défaut pour les requêtes API
export const getApiHeaders = (): Record<string, string> => {
  return {
    'X-Auth-Token': API_CONFIG.FOOTBALL_DATA.API_KEY,
    'Content-Type': 'application/json',
  };
};

export default API_CONFIG;