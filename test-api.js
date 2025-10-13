// Test rapide de l'API Football avec votre clé
const API_KEY = '79ec2a4d1fb949ea8dd86fab108b48c1';
const BASE_URL = 'https://api.football-data.org/v4';

async function testApi() {
  console.log('🏈 Test de l\'API Football-Data.org...');
  console.log('🔑 Clé API:', API_KEY.substring(0, 8) + '...');
  
  try {
    // Test 1: Récupération des compétitions
    console.log('\n📋 Test 1: Récupération des compétitions...');
    const response = await fetch(`${BASE_URL}/competitions`, {
      headers: {
        'X-Auth-Token': API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Succès ! Compétitions récupérées:', data.count);
    
    // Afficher quelques compétitions populaires
    const popularCompetitions = data.competitions?.filter(comp => 
      ['FL1', 'PL', 'PD', 'SA', 'BL1', 'CL'].includes(comp.code)
    );
    
    if (popularCompetitions && popularCompetitions.length > 0) {
      console.log('\n🏆 Compétitions populaires disponibles:');
      popularCompetitions.forEach(comp => {
        console.log(`   ${comp.code} - ${comp.name} (${comp.area.name})`);
      });
      
      // Test 2: Récupération des matchs pour la Ligue 1
      const ligue1 = popularCompetitions.find(c => c.code === 'FL1');
      if (ligue1) {
        console.log('\n⚽ Test 2: Récupération des matchs Ligue 1...');
        
        const matchesResponse = await fetch(`${BASE_URL}/competitions/${ligue1.id}/matches?status=SCHEDULED`, {
          headers: {
            'X-Auth-Token': API_KEY,
            'Content-Type': 'application/json'
          }
        });
        
        if (matchesResponse.ok) {
          const matchesData = await matchesResponse.json();
          console.log('✅ Succès ! Matchs à venir:', matchesData.count);
          
          if (matchesData.matches && matchesData.matches.length > 0) {
            console.log('\n📅 Prochains matchs Ligue 1:');
            matchesData.matches.slice(0, 5).forEach(match => {
              const date = new Date(match.utcDate).toLocaleDateString('fr-FR');
              console.log(`   ${match.homeTeam.shortName || match.homeTeam.name} vs ${match.awayTeam.shortName || match.awayTeam.name} - ${date}`);
            });
          }
        }
      }
    }
    
    console.log('\n🎉 Tests terminés avec succès !');
    console.log('✅ Votre clé API fonctionne parfaitement !');
    
  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error.message);
    
    if (error.message.includes('403')) {
      console.log('🔧 Vérifiez que votre clé API est correcte et active');
    } else if (error.message.includes('429')) {
      console.log('⏱️ Quota dépassé, attendez quelques minutes');
    } else {
      console.log('🌐 Vérifiez votre connexion internet');
    }
  }
}

testApi();