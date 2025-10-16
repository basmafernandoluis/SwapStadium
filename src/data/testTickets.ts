// Données de test pour voir les différents styles de cartes
export const testTickets = [
  {
    id: 'test-1',
    match: {
      homeTeam: 'Maroc',
      awayTeam: 'Nigeria', 
      competition: 'CAN 2025',
      stadium: 'Complexe Sportif Prince Moulay Abdellah',
      date: '2025-12-21'
    },
    currentSeat: {
      section: 'A',
      row: '12',
      number: 15
    },
    description: 'Excellent match d\'ouverture de la CAN au Maroc',
    userRating: 4.8,
    status: 'active',
    category: 'exchange'
  },
  {
    id: 'test-2', 
    match: {
      homeTeam: 'Real Madrid',
      awayTeam: 'Manchester City',
      competition: 'Champions League',
      stadium: 'Santiago Bernabéu',
      date: '2025-04-15'
    },
    currentSeat: {
      section: 'VIP',
      row: '5',
      number: 8
    },
    description: 'Demi-finale de Champions League - match exceptionnel',
    userRating: 5.0,
    status: 'active',
    category: 'exchange'
  },
  {
    id: 'test-3',
    match: {
      homeTeam: 'FC Barcelona', 
      awayTeam: 'Real Madrid',
      competition: 'La Liga',
      stadium: 'Camp Nou',
      date: '2025-03-20'
    },
    currentSeat: {
      section: 'B',
      row: '25', 
      number: 42
    },
    description: 'El Classico - le match le plus attendu de l\'année',
    userRating: 4.9,
    status: 'active',
    category: 'exchange'
  },
  {
    id: 'test-4',
    match: {
      homeTeam: 'France',
      awayTeam: 'Brésil',
      competition: 'World Cup 2026 Qualifications',
      stadium: 'Stade de France',
      date: '2025-11-15'
    },
    currentSeat: {
      section: 'C',
      row: '18',
      number: 20
    },
    description: 'Match de qualification pour la Coupe du Monde 2026',
    userRating: 4.7,
    status: 'active', 
    category: 'exchange'
  },
  {
    id: 'test-5',
    match: {
      homeTeam: 'Liverpool',
      awayTeam: 'Arsenal',
      competition: 'Premier League',
      stadium: 'Anfield',
      date: '2025-02-28'
    },
    currentSeat: {
      section: 'Kop',
      row: '30',
      number: 12
    },
    description: 'Match crucial pour le titre en Premier League',
    userRating: 4.6,
    status: 'active',
    category: 'exchange'
  },
  {
    id: 'test-6',
    match: {
      homeTeam: 'Juventus',
      awayTeam: 'AC Milan',
      competition: 'Serie A',
      stadium: 'Allianz Stadium',
      date: '2025-05-10'
    },
    currentSeat: {
      section: 'Sud',
      row: '15',
      number: 25
    },
    description: 'Derby d\'Italie - ambiance extraordinaire garantie',
    userRating: 4.5,
    status: 'active',
    category: 'exchange'
  }
];