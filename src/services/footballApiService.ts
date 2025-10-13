import { Alert } from 'react-native';
import { API_CONFIG, getApiUrl, getApiHeaders, isApiConfigured } from '../config/apiConfig';

// Interface pour les données des compétitions
export interface Competition {
  id: number;
  name: string;
  code: string;
  type: string;
  emblem?: string;
  area: {
    id: number;
    name: string;
    code: string;
    flag?: string;
  };
  currentSeason?: {
    id: number;
    startDate: string;
    endDate: string;
    currentMatchday: number;
  };
}

// Interface pour les équipes
export interface Team {
  id: number;
  name: string;
  shortName: string;
  tla: string; // Three Letter Abbreviation
  crest?: string;
  area: {
    id: number;
    name: string;
    code: string;
  };
  venue?: string;
}

// Interface pour les matchs
export interface Match {
  id: number;
  utcDate: string;
  status: 'SCHEDULED' | 'LIVE' | 'IN_PLAY' | 'PAUSED' | 'FINISHED' | 'POSTPONED' | 'SUSPENDED' | 'CANCELLED';
  matchday: number;
  stage: string;
  group?: string;
  lastUpdated: string;
  homeTeam: Team;
  awayTeam: Team;
  score: {
    winner?: 'HOME_TEAM' | 'AWAY_TEAM' | 'DRAW';
    duration: 'REGULAR' | 'EXTRA_TIME' | 'PENALTY_SHOOTOUT';
    fullTime: {
      home?: number;
      away?: number;
    };
    halfTime: {
      home?: number;
      away?: number;
    };
  };
  competition: {
    id: number;
    name: string;
    code: string;
    type: string;
    emblem?: string;
  };
  venue?: string;
}

// Interface pour la réponse de l'API
interface ApiResponse<T> {
  matches?: T[];
  competitions?: T[];
  teams?: T[];
  count: number;
  filters: any;
  competition?: Competition;
}

class FootballApiService {
  // Headers par défaut pour toutes les requêtes
  private static getHeaders(): HeadersInit {
    return getApiHeaders();
  }

  // Fonction utilitaire pour les requêtes API
  private static async makeRequest<T>(endpoint: string): Promise<T> {
    try {
      const response = await fetch(getApiUrl(endpoint), {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('Clé API invalide ou quota dépassé');
        } else if (response.status === 404) {
          throw new Error('Données non trouvées');
        } else if (response.status === 429) {
          throw new Error('Trop de requêtes. Veuillez attendre.');
        }
        throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('Erreur API Football:', error);
      throw new Error(error.message || 'Erreur de connexion à l\'API Football');
    }
  }

  /**
   * Récupère la liste des compétitions disponibles
   */
  static async getCompetitions(): Promise<Competition[]> {
    try {
      const response = await this.makeRequest<ApiResponse<Competition>>('/competitions');
      return response.competitions || [];
    } catch (error: any) {
      console.error('Erreur lors de la récupération des compétitions:', error);
      throw error;
    }
  }

  // Cache pour éviter les appels multiples
  private static competitionsCache: Competition[] | null = null;
  private static competitionsPromise: Promise<Competition[]> | null = null;

  /**
   * Récupère les compétitions les plus populaires (prédéfinies)
   */
  static async getPopularCompetitions(): Promise<Competition[]> {
    // Retourner le cache s'il existe
    if (this.competitionsCache) {
      return this.competitionsCache;
    }

    // Éviter les appels multiples simultanés
    if (this.competitionsPromise) {
      return this.competitionsPromise;
    }

    this.competitionsPromise = this.fetchPopularCompetitions();
    
    try {
      const result = await this.competitionsPromise;
      this.competitionsCache = result;
      return result;
    } finally {
      this.competitionsPromise = null;
    }
  }

  private static async fetchPopularCompetitions(): Promise<Competition[]> {
    try {
      // IDs des compétitions les plus populaires depuis la configuration
      const popularCompetitionIds = Object.values(API_CONFIG.FOOTBALL_DATA.POPULAR_COMPETITIONS);

      const competitions: Competition[] = [];
      
      // Appels séquentiels pour éviter le rate limiting
      for (const id of popularCompetitionIds) {
        try {
          const competition = await this.makeRequest<Competition>(`/competitions/${id}`);
          competitions.push(competition);
          // Pause de 200ms entre chaque appel
          await new Promise(resolve => setTimeout(resolve, 200));
        } catch (error) {
          console.warn(`Impossible de récupérer la compétition ${id}:`, error);
        }
      }

      return competitions;
    } catch (error: any) {
      console.error('Erreur lors de la récupération des compétitions populaires:', error);
      throw error;
    }
  }

  /**
   * Récupère les matchs d'une compétition
   */
  static async getMatchesByCompetition(
    competitionId: number, 
    options: {
      dateFrom?: string; // Format: YYYY-MM-DD
      dateTo?: string;   // Format: YYYY-MM-DD
      status?: string;   // SCHEDULED, LIVE, FINISHED
      matchday?: number;
    } = {}
  ): Promise<Match[]> {
    try {
      let endpoint = `/competitions/${competitionId}/matches`;
      const params = new URLSearchParams();

      // Ajouter les paramètres optionnels
      if (options.dateFrom) params.append('dateFrom', options.dateFrom);
      if (options.dateTo) params.append('dateTo', options.dateTo);
      if (options.status) params.append('status', options.status);
      if (options.matchday) params.append('matchday', options.matchday.toString());

      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }

      const response = await this.makeRequest<ApiResponse<Match>>(endpoint);
      return response.matches || [];
    } catch (error: any) {
      console.error('Erreur lors de la récupération des matchs:', error);
      throw error;
    }
  }

  /**
   * Récupère les matchs à venir (tous les championnats)
   */
  static async getUpcomingMatches(days: number = 30): Promise<Match[]> {
    try {
      const dateFrom = new Date().toISOString().split('T')[0];
      const dateTo = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const endpoint = `/matches?dateFrom=${dateFrom}&dateTo=${dateTo}&status=SCHEDULED`;
      const response = await this.makeRequest<ApiResponse<Match>>(endpoint);
      
      return response.matches || [];
    } catch (error: any) {
      console.error('Erreur lors de la récupération des matchs à venir:', error);
      throw error;
    }
  }

  /**
   * Recherche des matchs par équipes
   */
  static async searchMatchesByTeams(homeTeam: string, awayTeam?: string): Promise<Match[]> {
    try {
      // Récupérer les matchs à venir
      const matches = await this.getUpcomingMatches(90); // 90 jours
      
      // Filtrer par équipes
      return matches.filter(match => {
        const homeMatches = match.homeTeam.name.toLowerCase().includes(homeTeam.toLowerCase()) ||
                           match.homeTeam.shortName.toLowerCase().includes(homeTeam.toLowerCase());
        
        if (awayTeam) {
          const awayMatches = match.awayTeam.name.toLowerCase().includes(awayTeam.toLowerCase()) ||
                             match.awayTeam.shortName.toLowerCase().includes(awayTeam.toLowerCase());
          return homeMatches && awayMatches;
        }
        
        return homeMatches;
      });
    } catch (error: any) {
      console.error('Erreur lors de la recherche de matchs:', error);
      throw error;
    }
  }

  /**
   * Récupère les détails d'une équipe
   */
  static async getTeamById(teamId: number): Promise<Team> {
    try {
      const response = await this.makeRequest<Team>(`/teams/${teamId}`);
      return response;
    } catch (error: any) {
      console.error('Erreur lors de la récupération des détails de l\'équipe:', error);
      throw error;
    }
  }

  /**
   * Récupère les équipes d'une compétition
   */
  static async getTeamsByCompetition(competitionId: number): Promise<Team[]> {
    try {
      const response = await this.makeRequest<ApiResponse<Team>>(`/competitions/${competitionId}/teams`);
      return response.teams || [];
    } catch (error: any) {
      console.error('Erreur lors de la récupération des équipes:', error);
      throw error;
    }
  }

  /**
   * Formate une date pour l'affichage
   */
  static formatMatchDate(utcDate: string): { date: string; time: string } {
    const matchDate = new Date(utcDate);
    
    const date = matchDate.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    
    const time = matchDate.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
    
    return { date, time };
  }

  /**
   * Vérifie si la clé API est configurée
   */
  static isApiKeyConfigured(): boolean {
    return isApiConfigured();
  }

  /**
   * Affiche une alerte pour configurer l'API
   */
  static showApiKeyAlert(): void {
    Alert.alert(
      'Configuration API requise',
      'Pour utiliser cette fonctionnalité, vous devez configurer une clé API Football-Data.org.\n\n1. Créez un compte sur football-data.org\n2. Obtenez votre clé API\n3. Configurez-la dans footballApiService.ts',
      [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Ouvrir le site', onPress: () => {
          // Ici on pourrait ouvrir le navigateur
          console.log('Redirection vers football-data.org');
        }}
      ]
    );
  }
}

export default FootballApiService;

// Export des types pour utilisation dans d'autres composants
export type { Match as FootballMatch, Competition as FootballCompetition, Team as FootballTeam };