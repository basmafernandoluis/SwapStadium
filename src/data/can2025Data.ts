// Données officielles de la CAN 2025 - Maroc
// Source: CAF - TotalEnergies Africa Cup of Nations Morocco 2025
// Période: 21 décembre 2025 - 18 janvier 2026
// Version corrigée avec équipes et calendrier officiels

export interface Can2025Team {
  id: string;
  name: string;
  code: string; // Code FIFA à 3 lettres
  flag: string; // Emoji du drapeau
  group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
}

export interface Can2025Stadium {
  id: string;
  name: string;
  city: string;
  capacity: number;
}

export interface Can2025Match {
  id: string;
  matchNumber: number;
  date: string; // ISO date string
  time: string; // Format HH:mm
  homeTeam: string; // Team ID
  awayTeam: string; // Team ID
  stadium: string; // Stadium ID
  phase: 'GROUP' | 'ROUND_16' | 'QUARTER' | 'SEMI' | 'FINAL' | 'THIRD_PLACE';
  group?: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
}

// 24 équipes qualifiées pour la CAN 2025 (selon calendrier officiel CAF)
export const CAN_2025_TEAMS: Can2025Team[] = [
  // Groupe A - Pays hôte
  { id: 'MAR', name: 'Maroc', code: 'MAR', flag: '🇲🇦', group: 'A' },
  { id: 'MLI', name: 'Mali', code: 'MLI', flag: '🇲🇱', group: 'A' },
  { id: 'ZAM', name: 'Zambie', code: 'ZAM', flag: '🇿🇲', group: 'A' },
  { id: 'COM', name: 'Comores', code: 'COM', flag: '🇰🇲', group: 'A' },
  
  // Groupe B
  { id: 'EGY', name: 'Égypte', code: 'EGY', flag: '🇪🇬', group: 'B' },
  { id: 'RSA', name: 'Afrique du Sud', code: 'RSA', flag: '🇿🇦', group: 'B' },
  { id: 'ANG', name: 'Angola', code: 'ANG', flag: '🇦🇴', group: 'B' },
  { id: 'ZIM', name: 'Zimbabwe', code: 'ZIM', flag: '🇿🇼', group: 'B' },
  
  // Groupe C
  { id: 'NGA', name: 'Nigeria', code: 'NGA', flag: '🇳🇬', group: 'C' },
  { id: 'TUN', name: 'Tunisie', code: 'TUN', flag: '🇹🇳', group: 'C' },
  { id: 'UGA', name: 'Ouganda', code: 'UGA', flag: '🇺🇬', group: 'C' },
  { id: 'TAN', name: 'Tanzanie', code: 'TAN', flag: '🇹🇿', group: 'C' },
  
  // Groupe D
  { id: 'SEN', name: 'Sénégal', code: 'SEN', flag: '🇸🇳', group: 'D' },
  { id: 'BOT', name: 'Botswana', code: 'BOT', flag: '🇧🇼', group: 'D' },
  { id: 'COD', name: 'RD Congo', code: 'COD', flag: '🇨🇩', group: 'D' },
  { id: 'BEN', name: 'Bénin', code: 'BEN', flag: '🇧🇯', group: 'D' },
  
  // Groupe E
  { id: 'ALG', name: 'Algérie', code: 'ALG', flag: '🇩🇿', group: 'E' },
  { id: 'SUD', name: 'Soudan', code: 'SUD', flag: '🇸🇩', group: 'E' },
  { id: 'BUR', name: 'Burkina Faso', code: 'BUR', flag: '🇧🇫', group: 'E' },
  { id: 'EQG', name: 'Guinée Équatoriale', code: 'EQG', flag: '🇬🇶', group: 'E' },
  
  // Groupe F
  { id: 'CIV', name: 'Côte d\'Ivoire', code: 'CIV', flag: '🇨🇮', group: 'F' },
  { id: 'MOZ', name: 'Mozambique', code: 'MOZ', flag: '🇲🇿', group: 'F' },
  { id: 'CAM', name: 'Cameroun', code: 'CAM', flag: '🇨🇲', group: 'F' },
  { id: 'GAB', name: 'Gabon', code: 'GAB', flag: '🇬🇦', group: 'F' },
];

// Stades officiels de la CAN 2025 au Maroc (9 enceintes)
export const CAN_2025_STADIUMS: Can2025Stadium[] = [
  {
    id: 'PRINCE_MOULAY_ABDELLAH',
    name: 'Complexe Sportif Prince Moulay Abdellah',
    city: 'Rabat',
    capacity: 52000
  },
  {
    id: 'PRINCE_HERITIER_MOULAY_HASSAN',
    name: 'Complexe Sportif Prince Héritier Moulay El Hassan',
    city: 'Rabat',
    capacity: 38000
  },
  {
    id: 'MOHAMMED_V',
    name: 'Stade Mohammed V',
    city: 'Casablanca',
    capacity: 67000
  },
  {
    id: 'EL_BARID',
    name: 'Stade El Barid',
    city: 'Rabat',
    capacity: 15000
  },
  {
    id: 'COMPLEXE_FES',
    name: 'Complexe Sportif de Fès',
    city: 'Fès',
    capacity: 35000
  },
  {
    id: 'ANNEXE_OLYMPIQUE',
    name: 'Stade Annexe Olympique – Complexe Moulay Abdellah',
    city: 'Rabat',
    capacity: 25000
  },
  {
    id: 'GRAND_STADE_TANGER',
    name: 'Grand Stade de Tanger',
    city: 'Tanger',
    capacity: 65000
  },
  {
    id: 'GRAND_STADE_MARRAKECH',
    name: 'Grand Stade de Marrakech',
    city: 'Marrakech',
    capacity: 45000
  },
  {
    id: 'GRAND_STADE_AGADIR',
    name: 'Grand Stade d\'Agadir',
    city: 'Agadir',
    capacity: 45000
  }
];

// Calendrier complet des matches CAN 2025 - Basé sur le calendrier officiel CAF
export const CAN_2025_MATCHES: Can2025Match[] = [
  // PHASE DE GROUPES - Journée 1 (21-24 décembre 2025)
  
  // Dimanche 21 décembre 2025
  {
    id: 'CAN2025_001',
    matchNumber: 1,
    date: '2025-12-21',
    time: '18:00',
    homeTeam: 'MAR',
    awayTeam: 'COM',
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'GROUP',
    group: 'A'
  },

  // Lundi 22 décembre 2025
  {
    id: 'CAN2025_002',
    matchNumber: 2,
    date: '2025-12-22',
    time: '14:00',
    homeTeam: 'MLI',
    awayTeam: 'ZAM',
    stadium: 'MOHAMMED_V',
    phase: 'GROUP',
    group: 'A'
  },
  {
    id: 'CAN2025_003',
    matchNumber: 3,
    date: '2025-12-22',
    time: '17:00',
    homeTeam: 'EGY',
    awayTeam: 'ZIM',
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'GROUP',
    group: 'B'
  },
  {
    id: 'CAN2025_004',
    matchNumber: 4,
    date: '2025-12-22',
    time: '20:00',
    homeTeam: 'RSA',
    awayTeam: 'ANG',
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'GROUP',
    group: 'B'
  },

  // Mardi 23 décembre 2025
  {
    id: 'CAN2025_005',
    matchNumber: 5,
    date: '2025-12-23',
    time: '14:00',
    homeTeam: 'NGA',
    awayTeam: 'TAN',
    stadium: 'COMPLEXE_FES',
    phase: 'GROUP',
    group: 'C'
  },
  {
    id: 'CAN2025_006',
    matchNumber: 6,
    date: '2025-12-23',
    time: '17:00',
    homeTeam: 'TUN',
    awayTeam: 'UGA',
    stadium: 'ANNEXE_OLYMPIQUE',
    phase: 'GROUP',
    group: 'C'
  },
  {
    id: 'CAN2025_007',
    matchNumber: 7,
    date: '2025-12-23',
    time: '20:00',
    homeTeam: 'SEN',
    awayTeam: 'BOT',
    stadium: 'GRAND_STADE_TANGER',
    phase: 'GROUP',
    group: 'D'
  },
  {
    id: 'CAN2025_008',
    matchNumber: 8,
    date: '2025-12-23',
    time: '20:30',
    homeTeam: 'COD',
    awayTeam: 'BEN',
    stadium: 'EL_BARID',
    phase: 'GROUP',
    group: 'D'
  },

  // Mercredi 24 décembre 2025
  {
    id: 'CAN2025_009',
    matchNumber: 9,
    date: '2025-12-24',
    time: '14:00',
    homeTeam: 'ALG',
    awayTeam: 'SUD',
    stadium: 'PRINCE_HERITIER_MOULAY_HASSAN',
    phase: 'GROUP',
    group: 'E'
  },
  {
    id: 'CAN2025_010',
    matchNumber: 10,
    date: '2025-12-24',
    time: '17:00',
    homeTeam: 'BUR',
    awayTeam: 'EQG',
    stadium: 'MOHAMMED_V',
    phase: 'GROUP',
    group: 'E'
  },
  {
    id: 'CAN2025_011',
    matchNumber: 11,
    date: '2025-12-24',
    time: '20:00',
    homeTeam: 'CIV',
    awayTeam: 'MOZ',
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'GROUP',
    group: 'F'
  },
  {
    id: 'CAN2025_012',
    matchNumber: 12,
    date: '2025-12-24',
    time: '20:30',
    homeTeam: 'CAM',
    awayTeam: 'GAB',
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'GROUP',
    group: 'F'
  },

  // Vendredi 26 décembre 2025 - Journée 2
  {
    id: 'CAN2025_013',
    matchNumber: 13,
    date: '2025-12-26',
    time: '14:00',
    homeTeam: 'MAR',
    awayTeam: 'MLI',
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'GROUP',
    group: 'A'
  },
  {
    id: 'CAN2025_014',
    matchNumber: 14,
    date: '2025-12-26',
    time: '17:00',
    homeTeam: 'ZAM',
    awayTeam: 'COM',
    stadium: 'MOHAMMED_V',
    phase: 'GROUP',
    group: 'A'
  },
  {
    id: 'CAN2025_015',
    matchNumber: 15,
    date: '2025-12-26',
    time: '20:00',
    homeTeam: 'EGY',
    awayTeam: 'RSA',
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'GROUP',
    group: 'B'
  },
  {
    id: 'CAN2025_016',
    matchNumber: 16,
    date: '2025-12-26',
    time: '20:30',
    homeTeam: 'ANG',
    awayTeam: 'ZIM',
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'GROUP',
    group: 'B'
  },

  // Samedi 27 décembre 2025
  {
    id: 'CAN2025_017',
    matchNumber: 17,
    date: '2025-12-27',
    time: '14:00',
    homeTeam: 'NGA',
    awayTeam: 'TUN',
    stadium: 'COMPLEXE_FES',
    phase: 'GROUP',
    group: 'C'
  },
  {
    id: 'CAN2025_018',
    matchNumber: 18,
    date: '2025-12-27',
    time: '17:00',
    homeTeam: 'UGA',
    awayTeam: 'TAN',
    stadium: 'EL_BARID',
    phase: 'GROUP',
    group: 'C'
  },
  {
    id: 'CAN2025_019',
    matchNumber: 19,
    date: '2025-12-27',
    time: '20:00',
    homeTeam: 'COD',
    awayTeam: 'SEN',
    stadium: 'GRAND_STADE_TANGER',
    phase: 'GROUP',
    group: 'D'
  },
  {
    id: 'CAN2025_020',
    matchNumber: 20,
    date: '2025-12-27',
    time: '20:30',
    homeTeam: 'BEN',
    awayTeam: 'BOT',
    stadium: 'ANNEXE_OLYMPIQUE',
    phase: 'GROUP',
    group: 'D'
  },

  // Dimanche 28 décembre 2025
  {
    id: 'CAN2025_021',
    matchNumber: 21,
    date: '2025-12-28',
    time: '14:00',
    homeTeam: 'ALG',
    awayTeam: 'BUR',
    stadium: 'PRINCE_HERITIER_MOULAY_HASSAN',
    phase: 'GROUP',
    group: 'E'
  },
  {
    id: 'CAN2025_022',
    matchNumber: 22,
    date: '2025-12-28',
    time: '17:00',
    homeTeam: 'EQG',
    awayTeam: 'SUD',
    stadium: 'MOHAMMED_V',
    phase: 'GROUP',
    group: 'E'
  },
  {
    id: 'CAN2025_023',
    matchNumber: 23,
    date: '2025-12-28',
    time: '20:00',
    homeTeam: 'CAM',
    awayTeam: 'CIV',
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'GROUP',
    group: 'F'
  },
  {
    id: 'CAN2025_024',
    matchNumber: 24,
    date: '2025-12-28',
    time: '20:30',
    homeTeam: 'GAB',
    awayTeam: 'MOZ',
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'GROUP',
    group: 'F'
  },

  // Lundi 29 décembre 2025 - Journée 3
  {
    id: 'CAN2025_025',
    matchNumber: 25,
    date: '2025-12-29',
    time: '17:00',
    homeTeam: 'MAR',
    awayTeam: 'ZAM',
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'GROUP',
    group: 'A'
  },
  {
    id: 'CAN2025_026',
    matchNumber: 26,
    date: '2025-12-29',
    time: '17:00',
    homeTeam: 'COM',
    awayTeam: 'MLI',
    stadium: 'MOHAMMED_V',
    phase: 'GROUP',
    group: 'A'
  },
  {
    id: 'CAN2025_027',
    matchNumber: 27,
    date: '2025-12-29',
    time: '21:00',
    homeTeam: 'EGY',
    awayTeam: 'ANG',
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'GROUP',
    group: 'B'
  },
  {
    id: 'CAN2025_028',
    matchNumber: 28,
    date: '2025-12-29',
    time: '21:00',
    homeTeam: 'ZIM',
    awayTeam: 'RSA',
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'GROUP',
    group: 'B'
  },

  // Mardi 30 décembre 2025
  {
    id: 'CAN2025_029',
    matchNumber: 29,
    date: '2025-12-30',
    time: '17:00',
    homeTeam: 'NGA',
    awayTeam: 'UGA',
    stadium: 'COMPLEXE_FES',
    phase: 'GROUP',
    group: 'C'
  },
  {
    id: 'CAN2025_030',
    matchNumber: 30,
    date: '2025-12-30',
    time: '17:00',
    homeTeam: 'TAN',
    awayTeam: 'TUN',
    stadium: 'ANNEXE_OLYMPIQUE',
    phase: 'GROUP',
    group: 'C'
  },
  {
    id: 'CAN2025_031',
    matchNumber: 31,
    date: '2025-12-30',
    time: '21:00',
    homeTeam: 'BOT',
    awayTeam: 'COD',
    stadium: 'EL_BARID',
    phase: 'GROUP',
    group: 'D'
  },
  {
    id: 'CAN2025_032',
    matchNumber: 32,
    date: '2025-12-30',
    time: '21:00',
    homeTeam: 'BEN',
    awayTeam: 'SEN',
    stadium: 'GRAND_STADE_TANGER',
    phase: 'GROUP',
    group: 'D'
  },

  // Mercredi 31 décembre 2025
  {
    id: 'CAN2025_033',
    matchNumber: 33,
    date: '2025-12-31',
    time: '17:00',
    homeTeam: 'EQG',
    awayTeam: 'ALG',
    stadium: 'PRINCE_HERITIER_MOULAY_HASSAN',
    phase: 'GROUP',
    group: 'E'
  },
  {
    id: 'CAN2025_034',
    matchNumber: 34,
    date: '2025-12-31',
    time: '17:00',
    homeTeam: 'BUR',
    awayTeam: 'SUD',
    stadium: 'MOHAMMED_V',
    phase: 'GROUP',
    group: 'E'
  },
  {
    id: 'CAN2025_035',
    matchNumber: 35,
    date: '2025-12-31',
    time: '21:00',
    homeTeam: 'CAM',
    awayTeam: 'MOZ',
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'GROUP',
    group: 'F'
  },
  {
    id: 'CAN2025_036',
    matchNumber: 36,
    date: '2025-12-31',
    time: '21:00',
    homeTeam: 'CIV',
    awayTeam: 'GAB',
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'GROUP',
    group: 'F'
  },

  // HUITIÈMES DE FINALE (3-6 janvier 2026)
  {
    id: 'CAN2025_037',
    matchNumber: 37,
    date: '2026-01-03',
    time: '20:00',
    homeTeam: '1D', // 1er du groupe D
    awayTeam: '3B/E/F', // 3e meilleur des groupes B, E ou F
    stadium: 'GRAND_STADE_TANGER',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_038',
    matchNumber: 38,
    date: '2026-01-03',
    time: '20:00',
    homeTeam: '2A', // 2e du groupe A
    awayTeam: '2C', // 2e du groupe C
    stadium: 'MOHAMMED_V',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_039',
    matchNumber: 39,
    date: '2026-01-04',
    time: '20:00',
    homeTeam: '1A', // 1er du groupe A
    awayTeam: '3C/D/E', // 3e meilleur des groupes C, D ou E
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_040',
    matchNumber: 40,
    date: '2026-01-04',
    time: '20:00',
    homeTeam: '2B', // 2e du groupe B
    awayTeam: '2F', // 2e du groupe F
    stadium: 'EL_BARID',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_041',
    matchNumber: 41,
    date: '2026-01-05',
    time: '20:00',
    homeTeam: '1B', // 1er du groupe B
    awayTeam: '3A/C/D', // 3e meilleur des groupes A, C ou D
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_042',
    matchNumber: 42,
    date: '2026-01-05',
    time: '20:00',
    homeTeam: '1C', // 1er du groupe C
    awayTeam: '3A/B/F', // 3e meilleur des groupes A, B ou F
    stadium: 'COMPLEXE_FES',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_043',
    matchNumber: 43,
    date: '2026-01-06',
    time: '20:00',
    homeTeam: '1E', // 1er du groupe E
    awayTeam: '2D', // 2e du groupe D
    stadium: 'PRINCE_HERITIER_MOULAY_HASSAN',
    phase: 'ROUND_16'
  },
  {
    id: 'CAN2025_044',
    matchNumber: 44,
    date: '2026-01-06',
    time: '20:00',
    homeTeam: '1F', // 1er du groupe F
    awayTeam: '2E', // 2e du groupe E
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'ROUND_16'
  },

  // QUARTS DE FINALE (9-10 janvier 2026)
  {
    id: 'CAN2025_045',
    matchNumber: 45,
    date: '2026-01-09',
    time: '20:00',
    homeTeam: 'W38', // Vainqueur du match 38 (2A vs 2C)
    awayTeam: 'W37', // Vainqueur du match 37 (1D vs 3B/E/F)
    stadium: 'GRAND_STADE_TANGER',
    phase: 'QUARTER'
  },
  {
    id: 'CAN2025_046',
    matchNumber: 46,
    date: '2026-01-09',
    time: '20:00',
    homeTeam: 'W40', // Vainqueur du match 40 (2B vs 2F)
    awayTeam: 'W39', // Vainqueur du match 39 (1A vs 3C/D/E)
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'QUARTER'
  },
  {
    id: 'CAN2025_047',
    matchNumber: 47,
    date: '2026-01-10',
    time: '20:00',
    homeTeam: 'W43', // Vainqueur du match 43 (1E vs 2D)
    awayTeam: 'W42', // Vainqueur du match 42 (1C vs 3A/B/F)
    stadium: 'GRAND_STADE_MARRAKECH',
    phase: 'QUARTER'
  },
  {
    id: 'CAN2025_048',
    matchNumber: 48,
    date: '2026-01-10',
    time: '20:00',
    homeTeam: 'W41', // Vainqueur du match 41 (1B vs 3A/C/D)
    awayTeam: 'W44', // Vainqueur du match 44 (1F vs 2E)
    stadium: 'GRAND_STADE_AGADIR',
    phase: 'QUARTER'
  },

  // DEMI-FINALES (14 janvier 2026)
  {
    id: 'CAN2025_049',
    matchNumber: 49,
    date: '2026-01-14',
    time: '20:00',
    homeTeam: 'W45', // Vainqueur du quart W38 vs W37
    awayTeam: 'W48', // Vainqueur du quart W41 vs W44
    stadium: 'GRAND_STADE_TANGER',
    phase: 'SEMI'
  },
  {
    id: 'CAN2025_050',
    matchNumber: 50,
    date: '2026-01-14',
    time: '20:00',
    homeTeam: 'W47', // Vainqueur du quart W43 vs W42
    awayTeam: 'W46', // Vainqueur du quart W40 vs W39
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'SEMI'
  },

  // MATCH POUR LA 3e PLACE - PETITE FINALE (17 janvier 2026)
  {
    id: 'CAN2025_051',
    matchNumber: 51,
    date: '2026-01-17',
    time: '20:00',
    homeTeam: 'L49', // Perdant de la demi-finale 49
    awayTeam: 'L50', // Perdant de la demi-finale 50
    stadium: 'MOHAMMED_V',
    phase: 'THIRD_PLACE'
  },

  // FINALE (18 janvier 2026)
  {
    id: 'CAN2025_052',
    matchNumber: 52,
    date: '2026-01-18',
    time: '20:00',
    homeTeam: 'W49', // Vainqueur de la demi-finale 49
    awayTeam: 'W50', // Vainqueur de la demi-finale 50
    stadium: 'PRINCE_MOULAY_ABDELLAH',
    phase: 'FINAL'
  }
];

// Fonctions utilitaires
export const getTeamById = (id: string): Can2025Team | undefined => {
  return CAN_2025_TEAMS.find(team => team.id === id);
};

export const getStadiumById = (id: string): Can2025Stadium | undefined => {
  return CAN_2025_STADIUMS.find(stadium => stadium.id === id);
};

export const getMatchesByGroup = (group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'): Can2025Match[] => {
  return CAN_2025_MATCHES.filter(match => match.group === group);
};

export const getMatchesByPhase = (phase: 'GROUP' | 'ROUND_16' | 'QUARTER' | 'SEMI' | 'FINAL' | 'THIRD_PLACE'): Can2025Match[] => {
  return CAN_2025_MATCHES.filter(match => match.phase === phase);
};

export const getTeamsByGroup = (group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'): Can2025Team[] => {
  return CAN_2025_TEAMS.filter(team => team.group === group);
};

export const formatMatchName = (match: Can2025Match): string => {
  const homeTeam = getTeamById(match.homeTeam);
  const awayTeam = getTeamById(match.awayTeam);
  
  // Si les équipes sont connues (phase de groupes généralement)
  if (homeTeam && awayTeam) {
    return `${homeTeam.name} vs ${awayTeam.name}`;
  }
  
  // Pour les phases finales avec désignations
  const formatTeamDesignation = (teamId: string): string => {
    if (teamId.match(/^[1-3][A-F]$/)) return `${teamId[0]}er ${teamId[1]}`;
    if (teamId.match(/^[1-3][A-F]\/[A-F]\/[A-F]$/)) return `3e ${teamId.slice(1)}`;
    if (teamId.match(/^W\d+$/)) return `V${teamId.slice(1)}`;
    if (teamId.match(/^L\d+$/)) return `P${teamId.slice(1)}`;
    return teamId === 'TBD' ? 'TBD' : teamId;
  };
  
  const phaseNames: Record<string, string> = {
    'GROUP': 'Groupe',
    'ROUND_16': '1/8',
    'QUARTER': '1/4', 
    'SEMI': '1/2',
    'THIRD_PLACE': '3e place',
    'FINAL': 'Finale'
  };
  
  const phase = match.phase === 'GROUP' ? `${phaseNames[match.phase]} ${match.group}` : phaseNames[match.phase];
  
  return `${formatTeamDesignation(match.homeTeam)} vs ${formatTeamDesignation(match.awayTeam)} - ${phase}`;
};

export const formatMatchForTicket = (match: Can2025Match) => {
  const stadium = getStadiumById(match.stadium);
  
  if (!stadium) return null;
  
  // Pour les phases finales, on utilise les désignations de qualification
  const formatTeamDesignation = (teamId: string): string => {
    // Équipes de phases de groupes
    if (teamId.match(/^[1-3][A-F]$/)) return `${teamId[0]}er/e du Groupe ${teamId[1]}`;
    if (teamId.match(/^[1-3][A-F]\/[A-F]\/[A-F]$/)) return `3e meilleur des Groupes ${teamId.slice(1)}`;
    
    // Vainqueurs de matches précédents
    if (teamId.match(/^W\d+$/)) return `Vainqueur Match ${teamId.slice(1)}`;
    
    // Perdants de matches précédents 
    if (teamId.match(/^L\d+$/)) return `Perdant Match ${teamId.slice(1)}`;
    
    // Équipes connues
    const team = getTeamById(teamId);
    if (team) return team.name;
    
    // Cas par défaut
    return teamId === 'TBD' ? 'À déterminer' : teamId;
  };
  
  const homeTeam = getTeamById(match.homeTeam);
  const awayTeam = getTeamById(match.awayTeam);
  
  // Si les équipes sont déjà connues (phase de groupes)
  if (homeTeam && awayTeam) {
    return {
      homeTeam: homeTeam.name,
      awayTeam: awayTeam.name,
      stadium: stadium.name,
      competition: 'CAN 2025',
      date: match.date,
      time: match.time,
      city: stadium.city,
      phase: match.phase,
      group: match.group
    };
  }
  
  // Pour les phases finales avec désignations
  const phaseNames: Record<string, string> = {
    'ROUND_16': 'Huitièmes de Finale',
    'QUARTER': 'Quarts de Finale', 
    'SEMI': 'Demi-Finales',
    'THIRD_PLACE': 'Petite Finale',
    'FINAL': 'FINALE'
  };
  
  return {
    homeTeam: formatTeamDesignation(match.homeTeam),
    awayTeam: formatTeamDesignation(match.awayTeam),
    stadium: stadium.name,
    competition: `CAN 2025 - ${phaseNames[match.phase] || match.phase}`,
    date: match.date,
    time: match.time,
    city: stadium.city,
    phase: match.phase,
    matchNumber: match.matchNumber
  };
};

// Normalisation avancée pour la recherche - mise à jour avec nouvelles équipes
export const normalizeTeamName = (input: string): string => {
  const normalizedInput = input.toLowerCase().trim();
  
  // Mapping des variantes courantes selon les équipes qualifiées
  const teamMappings: Record<string, string> = {
    // Maroc (pays hôte)
    'morocco': 'Maroc',
    'maroc': 'Maroc',
    'marokko': 'Maroc',
    
    // Grandes nations
    'egypt': 'Égypte',
    'egypte': 'Égypte',
    'nigeria': 'Nigeria',
    'senegal': 'Sénégal',
    'sénégal': 'Sénégal',
    'algeria': 'Algérie',
    'algerie': 'Algérie',
    'algérie': 'Algérie',
    'tunisia': 'Tunisie',
    'tunisie': 'Tunisie',
    'cameroon': 'Cameroun',
    'cameroun': 'Cameroun',
    'cote d\'ivoire': 'Côte d\'Ivoire',
    'côte d\'ivoire': 'Côte d\'Ivoire',
    'ivory coast': 'Côte d\'Ivoire',
    'south africa': 'Afrique du Sud',
    'afrique du sud': 'Afrique du Sud',
    
    // Autres équipes
    'mali': 'Mali',
    'zambia': 'Zambie',
    'zambie': 'Zambie',
    'comoros': 'Comores',
    'comores': 'Comores',
    'angola': 'Angola',
    'zimbabwe': 'Zimbabwe',
    'uganda': 'Ouganda',
    'ouganda': 'Ouganda',
    'tanzania': 'Tanzanie',
    'tanzanie': 'Tanzanie',
    'botswana': 'Botswana',
    'rd congo': 'RD Congo',
    'congo': 'RD Congo',
    'democratic republic of congo': 'RD Congo',
    'benin': 'Bénin',
    'bénin': 'Bénin',
    'sudan': 'Soudan',
    'soudan': 'Soudan',
    'burkina faso': 'Burkina Faso',
    'burkina': 'Burkina Faso',
    'equatorial guinea': 'Guinée Équatoriale',
    'guinée équatoriale': 'Guinée Équatoriale',
    'mozambique': 'Mozambique',
    'gabon': 'Gabon'
  };
  
  return teamMappings[normalizedInput] || input;
};

// Export par défaut pour compatibilité
export default {
  CAN_2025_TEAMS,
  CAN_2025_STADIUMS,
  CAN_2025_MATCHES,
  getTeamById,
  getStadiumById,
  getMatchesByGroup,
  getMatchesByPhase,
  getTeamsByGroup,
  formatMatchName,
  formatMatchForTicket,
  normalizeTeamName
};