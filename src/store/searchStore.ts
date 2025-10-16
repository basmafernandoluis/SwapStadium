// Store simple pour gérer les paramètres de recherche
class SearchStore {
  private eventFilter: string = '';
  private competitionFilter: string = '';
  private searchQuery: string = '';
  
  setEventFilter(eventFilter: string, competitionFilter: string = '', searchQuery: string = '') {
    console.log('🏪 STORE - Paramètres définis:', { eventFilter, competitionFilter, searchQuery });
    this.eventFilter = eventFilter;
    this.competitionFilter = competitionFilter;
    this.searchQuery = searchQuery;
  }
  
  getFilters() {
    const filters = {
      eventFilter: this.eventFilter,
      competitionFilter: this.competitionFilter,
      searchQuery: this.searchQuery
    };
    console.log('🏪 STORE - Paramètres récupérés:', filters);
    return filters;
  }
  
  clearFilters() {
    console.log('🏪 STORE - Paramètres effacés');
    this.eventFilter = '';
    this.competitionFilter = '';
    this.searchQuery = '';
  }
}

export const searchStore = new SearchStore();