import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator, Modal, ScrollView, SectionList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { useNavigation, NavigationProp, useRoute, RouteProp } from '@react-navigation/native';
import { ExchangeService, ExchangeRequest } from '../../services/exchangeService';
import { AuthService } from '../../services/authService';
import { TicketService, Ticket } from '../../services/ticketService';
import { useGlobalToast } from '../../contexts/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { firestore } from '../../services/firebase';
import { RootStackParamList } from '../../navigation/AppNavigator';
import GuestPrompt from '../../components/GuestPrompt';


interface DecoratedExchange extends ExchangeRequest { fromTitle?: string; toTitle?: string; selectedFromTitle?: string; }

// Error boundary to prevent a rendering exception from crashing the whole screen
class ExchangesRenderBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error?: any }>{
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: undefined };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  componentDidCatch(error: any, info: any) {
    try { console.error('[ExchangesScreen][Boundary] Render error caught:', error, info); } catch {}
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{flex:1, alignItems:'center', justifyContent:'center', padding:16}}>
          <Ionicons name="alert-circle" size={28} color={colors.error} />
          <Text style={{marginTop:8, color: colors.textPrimary, fontWeight:'700'}}>Erreur d'affichage des échanges</Text>
          <Text style={{marginTop:4, color: colors.textSecondary, textAlign:'center'}}>Un problème est survenu lors de l'affichage. Les détails ont été consignés dans la console.</Text>
        </View>
      );
    }
    return this.props.children as any;
  }
}

const ExchangesScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Exchanges'>>();
  const { user } = useAuth();
  const myUid = (user as any)?.uid || (user as any)?.id || AuthService.getCurrentUser()?.uid || null;
  const { showError, showSuccess } = useGlobalToast();

  // Fonction pour obtenir le drapeau selon les équipes
  const getTeamFlag = (homeTeam: string, awayTeam: string) => {
    const teams = (homeTeam + ' ' + awayTeam).toLowerCase();
    
    // Drapeaux spécifiques par équipe
    if (teams.includes('maroc') || teams.includes('morocco')) return '🇲🇦';
    if (teams.includes('egypte') || teams.includes('egypt')) return '🇪🇬';
    if (teams.includes('algérie') || teams.includes('algeria')) return '🇩🇿';
    if (teams.includes('tunisia') || teams.includes('tunisie')) return '🇹🇳';
    if (teams.includes('senegal') || teams.includes('sénégal')) return '🇸🇳';
    if (teams.includes('cameroun') || teams.includes('cameroon')) return '🇨🇲';
    if (teams.includes('nigeria')) return '🇳🇬';
    if (teams.includes('ghana')) return '🇬🇭';
    if (teams.includes('mali')) return '🇲🇱';
    if (teams.includes('burkina')) return '🇧🇫';
    if (teams.includes('côte') || teams.includes('ivoire') || teams.includes('ivory')) return '🇨🇮';
    
    // Équipes européennes
    if (teams.includes('france')) return '🇫🇷';
    if (teams.includes('espagne') || teams.includes('spain')) return '🇪🇸';
    if (teams.includes('portugal')) return '🇵🇹';
    if (teams.includes('italie') || teams.includes('italy')) return '🇮🇹';
    if (teams.includes('allemagne') || teams.includes('germany')) return '🇩🇪';
    if (teams.includes('angleterre') || teams.includes('england')) return '🏴󠁧󠁢󠁥󠁮󠁧󠁿';
    if (teams.includes('belgique') || teams.includes('belgium')) return '🇧🇪';
    if (teams.includes('pays-bas') || teams.includes('netherlands')) return '🇳🇱';
    
    // Drapeaux par défaut selon la compétition
    return '⚽'; // Icône générique
  };

  // Fonction pour obtenir la couleur et l'icône selon la compétition
  const getCompetitionStyle = (competition: string, homeTeam?: string, awayTeam?: string) => {
    const comp = competition.toLowerCase();
    
    if (comp.includes('can') || comp.includes('caf') || comp.includes('maroc') || comp.includes('morocco') || comp.includes('africa')) {
      return {
        gradient: ['#800000', '#b91c1c'],
        icon: getTeamFlag(homeTeam || '', awayTeam || ''),
        badge: 'CAN 2025',
        badgeColor: '#fbbf24'
      };
    } else if (comp.includes('champions') || comp.includes('uefa') || comp.includes('champion')) {
      return {
        gradient: ['#010159', '#1e40af'],
        icon: getTeamFlag(homeTeam || '', awayTeam || ''),
        badge: 'UCL',
        badgeColor: '#3b82f6'
      };
    } else if (comp.includes('world') || comp.includes('mondial') || comp.includes('coupe du monde')) {
      return {
        gradient: ['#4c1d95', '#7c3aed'],
        icon: getTeamFlag(homeTeam || '', awayTeam || ''),
        badge: 'World Cup',
        badgeColor: '#8b5cf6'
      };
    } else if (comp.includes('liga') || comp.includes('laliga')) {
      return {
        gradient: ['#dc2626', '#ef4444'],
        icon: getTeamFlag(homeTeam || '', awayTeam || ''),
        badge: 'LaLiga',
        badgeColor: '#f87171'
      };
    } else if (comp.includes('premier') || comp.includes('epl')) {
      return {
        gradient: ['#059669', '#10b981'],
        icon: getTeamFlag(homeTeam || '', awayTeam || ''),
        badge: 'EPL',
        badgeColor: '#34d399'
      };
    }
    
    // Style par défaut
    return {
      gradient: ['#6b7280', '#9ca3af'],
      icon: '⚽',
      badge: 'Match',
      badgeColor: '#d1d5db'
    };
  };
  const [incoming, setIncoming] = useState<DecoratedExchange[]>([]);
  const [outgoing, setOutgoing] = useState<DecoratedExchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectVisible, setSelectVisible] = useState(false);
  const [selectingFor, setSelectingFor] = useState<ExchangeRequest | null>(null);
  const [requesterActiveTickets, setRequesterActiveTickets] = useState<Ticket[]>([]);
  const [selectedFromId, setSelectedFromId] = useState<string | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [detailsFor, setDetailsFor] = useState<DecoratedExchange | null>(null);
  const [detailsFromTicket, setDetailsFromTicket] = useState<Ticket | null>(null);
  const [detailsToTicket, setDetailsToTicket] = useState<Ticket | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const incomingRef = useRef<DecoratedExchange[]>([]);
  const outgoingRef = useRef<DecoratedExchange[]>([]);
  const rawCounterpartsRef = useRef<Record<string, { email?: string; phone?: string; whatsapp?: string }>>({});
  const rawStatusRef = useRef<Record<string, 'loading'|'loaded'|'error'>>({});
  const [rawVersion, setRawVersion] = useState(0);

  // Simple cache pour éviter des fetchs répétés et réduire la latence
  const titleCacheRef = useRef<Record<string, string>>({});
  const decorate = useCallback(async (reqs: ExchangeRequest[]): Promise<DecoratedExchange[]> => {
    const cache = titleCacheRef.current;
    const map: Record<string,string> = {};
    const needIds = Array.from(new Set(
      reqs.flatMap(r => [r.fromTicketId, r.toTicketId, r.selectedFromTicketId].filter(Boolean) as string[])
    ));
    const misses = needIds.filter(id => !cache[id]);
    if (misses.length) {
      await Promise.all(misses.map(async id => {
        try { const t = await TicketService.getTicketById(id); if (t?.id) cache[id] = t.title || `${t.match.homeTeam} vs ${t.match.awayTeam}`; }
        catch {}
      }));
    }
    needIds.forEach(id => { if (cache[id]) map[id] = cache[id]; });
    return reqs.map(r => ({
      ...r,
      fromTitle: map[r.fromTicketId],
      toTitle: map[r.toTicketId],
      selectedFromTitle: r.selectedFromTicketId ? map[r.selectedFromTicketId] : undefined
    }));
  }, []);

  // Real-time subscriptions
  // Mécanisme de fusion et versionnage pour éviter les courses entre flux
  const versionRef = useRef(0);
  const rawMapRef = useRef<Record<string, ExchangeRequest>>({});
  const incomingIdsRef = useRef<Set<string>>(new Set());
  const outgoingIdsRef = useRef<Set<string>>(new Set());
  const stableUidRef = useRef<string | null>(myUid);
  useEffect(() => { if (myUid) stableUidRef.current = myUid; }, [myUid]);

  const recomputeAndDecorate = useCallback(async () => {
  const my = stableUidRef.current || myUid;
    const version = ++versionRef.current;
    const ids = new Set<string>([...incomingIdsRef.current, ...outgoingIdsRef.current]);
    const allRaw: ExchangeRequest[] = Array.from(ids).map(id => rawMapRef.current[id]).filter(Boolean) as ExchangeRequest[];
    // Décoration unique
    const decorated = await decorate(allRaw);
    if (version !== versionRef.current) return; // abandon si plus récent arrivé
    // Split stablement + tri par statut puis par date (updatedAt desc)
    const prio: Record<string, number> = { pending: 0, accepted: 1, completed: 2, rejected: 3, cancelled: 4 };
    const cmp = (a: DecoratedExchange, b: DecoratedExchange) => {
      const pa = prio[a.status] ?? 99;
      const pb = prio[b.status] ?? 99;
      if (pa !== pb) return pa - pb;
      const ua = new Date(a.updatedAt as any).getTime();
      const ub = new Date(b.updatedAt as any).getTime();
      return ub - ua;
    };
    const inc = decorated.filter(r => my && r.toUserId === my).sort(cmp);
    const out = decorated.filter(r => my && r.fromUserId === my).sort(cmp);
    const sameKey = (x: DecoratedExchange) => [
      x.id,
      x.status,
      x.selectedFromTicketId,
      x.fromCompletedConfirmed ? 1 : 0,
      x.toCompletedConfirmed ? 1 : 0,
      new Date(x.updatedAt as any).getTime()
    ].join('|');
    const arraysEqual = (A: DecoratedExchange[], B: DecoratedExchange[]) => {
      if (A.length !== B.length) return false;
      for (let i=0;i<A.length;i++) {
        const a = A[i], b = B[i];
        if (!a || !b) return false;
        if (sameKey(a) !== sameKey(b)) return false;
      }
      return true;
    };
    if (!arraysEqual(incomingRef.current, inc)) {
      incomingRef.current = inc;
      setIncoming(inc);
    }
    if (!arraysEqual(outgoingRef.current, out)) {
      outgoingRef.current = out;
      setOutgoing(out);
    }
  }, [decorate]);
  useEffect(() => {
    if (!user || !myUid) {
      // En mode invité, pas d'abonnements et pas de spinner bloquant
      setLoading(false);
      return;
    }
    try { console.log('[ExchangesScreen] subscribing with uid =', myUid); } catch {}
    setLoading(true);
    const unsubIn = ExchangeService.subscribeIncoming((reqs) => {
      try { console.log('[ExchangesScreen] incoming update count =', reqs?.length || 0, 'uids sample =', reqs?.slice?.(0,3)?.map(r=>({id:r.id, to:r.toUserId, from:r.fromUserId}))); } catch {}
      // rafraîchir map + set des ids
      incomingIdsRef.current = new Set(reqs.map(r => r.id!).filter(Boolean));
      reqs.forEach(r => {
        if (!r.id) return;
        const prev = rawMapRef.current[r.id];
        if (!prev || new Date(r.updatedAt).getTime() >= new Date(prev.updatedAt as any).getTime()) {
          rawMapRef.current[r.id] = r;
        }
      });
      recomputeAndDecorate();
    });
    const unsubOut = ExchangeService.subscribeOutgoing((reqs) => {
      try { console.log('[ExchangesScreen] outgoing update count =', reqs?.length || 0, 'uids sample =', reqs?.slice?.(0,3)?.map(r=>({id:r.id, to:r.toUserId, from:r.fromUserId}))); } catch {}
      outgoingIdsRef.current = new Set(reqs.map(r => r.id!).filter(Boolean));
      reqs.forEach(r => {
        if (!r.id) return;
        const prev = rawMapRef.current[r.id];
        if (!prev || new Date(r.updatedAt).getTime() >= new Date(prev.updatedAt as any).getTime()) {
          rawMapRef.current[r.id] = r;
        }
      });
      recomputeAndDecorate();
    });
    const timer = setTimeout(() => setLoading(false), 250);
    return () => { unsubIn(); unsubOut(); clearTimeout(timer); };
  }, [user, recomputeAndDecorate]);

  // Handle focusRequestId from navigation params
  const listRef = useRef<SectionList<any>>(null);
  useEffect(() => {
    const target = route?.params?.focusRequestId;
    if (target) setFocusId(target);
  }, [route?.params?.focusRequestId]);

  useEffect(() => {
    if (!focusId) return;
    // Find index and scroll
    const all = [
      { key: 'incoming', data: incoming },
      { key: 'outgoing', data: outgoing },
    ];
    let sectionIndex = -1;
    let itemIndex = -1;
    for (let s = 0; s < all.length; s++) {
      const idx = all[s].data.findIndex((r) => r.id === focusId);
      if (idx >= 0) { sectionIndex = s; itemIndex = idx; break; }
    }
    if (sectionIndex >= 0 && itemIndex >= 0) {
      try {
        listRef.current?.scrollToLocation({ sectionIndex, itemIndex, animated: true, viewPosition: 0.3 });
        setHighlightId(focusId);
        // Auto-clear highlight after a few seconds
        const t = setTimeout(() => setHighlightId(null), 3500);
        return () => clearTimeout(t);
      } catch {}
    }
  }, [focusId, incoming, outgoing]);

  // Fetch raw counterpart contacts for completed items to power quick actions
  useEffect(() => {
    const my = stableUidRef.current || myUid;
    if (!my) return;
    const all = [...incomingRef.current, ...outgoingRef.current];
    const completed = all.filter(r => r.status === 'completed');
    const uids = Array.from(new Set(completed.map(r => (r.fromUserId === my ? r.toUserId : r.fromUserId))));
    
    console.log(`[DEBUG][ExchangesScreen] Contact loading check:`, {
      totalExchanges: all.length,
      completedExchanges: completed.length,
      uidsToFetch: uids
    });
    
    let cancelled = false;
    (async () => {
      try {
        const toFetch = uids.filter(uid => rawStatusRef.current[uid] !== 'loaded');
        if (!toFetch.length) {
          console.log(`[DEBUG][ExchangesScreen] All contacts already loaded`);
          return;
        }
        
        console.log(`[DEBUG][ExchangesScreen] Fetching contacts for UIDs:`, toFetch);
        
        // Mark loading
        toFetch.forEach(uid => { rawStatusRef.current[uid] = 'loading'; });
        setRawVersion(v => v + 1);
        const results = await Promise.all(toFetch.map(async uid => {
          try { 
            const s = await firestore.collection('users').doc(uid).get(); 
            const data = s.exists ? (s.data() as any) : {};
            console.log(`[DEBUG][ExchangesScreen] Fetched contact for ${uid}:`, {
              email: data.email,
              phone: data.phone,
              whatsapp: data.whatsapp
            });
            return { uid, data }; 
          } catch (e) { 
            console.error(`[DEBUG][ExchangesScreen] Error fetching contact for ${uid}:`, e);
            return { uid, data: {} }; 
          }
        }));
        const next: Record<string, { email?: string; phone?: string; whatsapp?: string }> = { ...rawCounterpartsRef.current };
        for (const r of results) {
          const d = r.data || {};
          next[r.uid] = {
            email: d.email || undefined,
            phone: d.phone || undefined,
            whatsapp: d.whatsapp || undefined,
          };
          rawStatusRef.current[r.uid] = 'loaded';
        }
        if (!cancelled) { 
          rawCounterpartsRef.current = next; 
          setRawVersion(v => v + 1); 
          console.log(`[DEBUG][ExchangesScreen] Updated contacts:`, next);
        }
      } catch (e) {
        console.error(`[DEBUG][ExchangesScreen] Contact fetching error:`, e);
      }
    })();
    return () => { cancelled = true; };
  }, [incoming, outgoing]);

  const onRefresh = async () => { 
    // Dans le mode temps réel, on force simplement un redecorate manuel (snapshots déjà actifs)
    setRefreshing(true); 
    try {
      await recomputeAndDecorate();
    } finally { setRefreshing(false); }
  };

  const actOn = async (action: 'accept'|'reject'|'cancel', id: string) => {
    try {
      let res;
      if (action === 'accept') res = await ExchangeService.accept(id);
      else if (action === 'reject') res = await ExchangeService.reject(id);
      else res = await ExchangeService.cancel(id);
      if (!res.success) showError(res.error || 'Action échouée');
      // Afficher un toast si l'acceptation a entraîné l'annulation d'autres demandes
      if (res.success && typeof (res as any).cancelledCount === 'number' && (res as any).cancelledCount > 0) {
        const n = (res as any).cancelledCount;
        showSuccess(n > 1 ? `${n} autres demandes ont été annulées` : `1 autre demande a été annulée`);
      }
      // Force la recomposition immédiate pour éviter un clignotement
      await recomputeAndDecorate();
      // Invalidation du cache des titres pour forcer le rechargement
      titleCacheRef.current = {};
      // Force une nouvelle version pour déclencher le rechargement des contacts
      setRawVersion(v => v + 1);
    } catch (e:any){
      console.error('Exchange action error', e); showError('Erreur action');
    }
  };

  const openSelectForAccept = async (req: ExchangeRequest) => {
    try {
      const list = await TicketService.getUserActiveTickets(req.fromUserId);
      if (!list.success) { showError(list.error || 'Impossible de charger'); return; }
      const tickets = list.tickets || [];
      if (!tickets.length) { showError("L'utilisateur n'a aucun billet actif"); return; }
      setRequesterActiveTickets(tickets);
      setSelectedFromId(tickets[0]?.id || null);
      setSelectingFor(req);
      setSelectVisible(true);
    } catch (e:any) {
      console.error('openSelectForAccept error', e);
      showError('Erreur de chargement');
    }
  };

  const openDetails = async (item: DecoratedExchange) => {
    setDetailsFor(item);
    setDetailsVisible(true);
    setDetailsLoading(true);
    setDetailsFromTicket(null);
    setDetailsToTicket(null);
    try {
      const fromId = item.selectedFromTicketId || item.fromTicketId;
      const toId = item.toTicketId;
      const [from, to] = await Promise.all([
        TicketService.getTicketById(fromId),
        TicketService.getTicketById(toId)
      ]);
      if (from && from.id) setDetailsFromTicket(from);
      if (to && to.id) setDetailsToTicket(to);
    } catch (e) {
      // noop; UI will show fallbacks
    } finally {
      setDetailsLoading(false);
    }
  };

  const confirmAcceptWithSelection = async () => {
    if (!selectingFor || !selectedFromId) return;
    try {
      const res = await ExchangeService.acceptWithSelection(selectingFor.id!, selectedFromId);
      if (!res.success) {
        showError(res.error || 'Acceptation échouée');
      } else {
        if (typeof (res as any).cancelledCount === 'number' && (res as any).cancelledCount > 0) {
          const n = (res as any).cancelledCount;
          showSuccess(n > 1 ? `${n} autres demandes ont été annulées` : `1 autre demande a été annulée`);
        }
        showSuccess('✅ Échange accepté ! Vous pouvez maintenant confirmer la finalisation.');
        // Force la mise à jour immédiate
        await recomputeAndDecorate();
        titleCacheRef.current = {};
        setRawVersion(v => v + 1);
      }
      setSelectVisible(false);
      setSelectingFor(null);
      setSelectedFromId(null);
    } catch (e:any) {
      console.error('confirmAcceptWithSelection error', e);
      showError('Erreur d\'acceptation');
    }
  };

  // Helpers quick actions (best-effort based on masked; works if phone/whatsapp not fully masked)
  const openEmail = async (emailMasked?: string) => {
    if (!emailMasked) return;
    // If masked, attempt to open anyway; users can edit address
    try { await (await import('react-native')).Linking.openURL(`mailto:${emailMasked}`); } catch {}
  };
  const openCall = async (masked?: string) => {
    if (!masked) return;
    const number = masked.replace(/[^+\d]/g, '');
    if (!number) return;
    try { await (await import('react-native')).Linking.openURL(`tel:${number}`); } catch {}
  };
  const openWhatsApp = async (masked?: string) => {
    if (!masked) return;
    const number = masked.replace(/[^+\d]/g, '');
    if (!number) return;
    try {
      const { Linking } = await import('react-native');
      const can = await Linking.canOpenURL('whatsapp://send');
      if (can) await Linking.openURL(`whatsapp://send?phone=${number}`); else await Linking.openURL(`https://wa.me/${number}`);
    } catch {}
  };

  const renderReq = ({ item }: { item: DecoratedExchange }) => {
    const isIncoming = !!myUid && item.toUserId === myUid;
    const isOutgoing = !!myUid && item.fromUserId === myUid;
    const counterpartUid = myUid ? (item.fromUserId === myUid ? item.toUserId : item.fromUserId) : null;
    const raw = counterpartUid ? rawCounterpartsRef.current[counterpartUid] : undefined;
    const isRawLoading = counterpartUid ? rawStatusRef.current[counterpartUid] === 'loading' : false;
    
    // Safe string rendering
    const safeString = (val: any) => val ? String(val) : '';
    const fromTitle = safeString(item.selectedFromTitle || item.fromTitle || item.fromTicketId);
    const toTitle = safeString(item.toTitle || item.toTicketId);
    
    // Extraire les détails des billets pour le style
    const fromTicketInfo = fromTitle.split(' vs ');
    const toTicketInfo = toTitle.split(' vs ');
    
    // Obtenir le style de compétition basé sur les titres
    const fromCompStyle = getCompetitionStyle('can', fromTicketInfo[0], fromTicketInfo[1]);
    const toCompStyle = getCompetitionStyle('can', toTicketInfo[0], toTicketInfo[1]);
    
    return (
      <View style={styles.reqCard}>
        {/* En-tête avec type d'échange et statut */}
        <View style={styles.exchangeHeader}>
          <View style={styles.exchangeTypeContainer}>
            <Ionicons 
              name={isIncoming ? "arrow-down-circle" : "arrow-up-circle"} 
              size={20} 
              color={isIncoming ? colors.success : colors.primary} 
            />
            <Text style={styles.exchangeType}>
              {isIncoming ? "Demande reçue" : "Demande envoyée"}
            </Text>
          </View>
          <View style={[styles.statusBadge, {backgroundColor:
            item.status==='pending'? colors.status.pending :
            item.status==='accepted'? colors.status.accepted :
            item.status==='completed'? colors.status.completed :
            item.status==='rejected'? colors.status.rejected : colors.status.cancelled}]}>
            <Text style={styles.statusText}>{safeString(item.status)}</Text>
          </View>
        </View>

        {/* Section des billets avec style amélioré */}
        <View style={styles.ticketsSection}>
          {/* Billet source */}
          <View style={[styles.ticketCard, { 
            backgroundColor: fromCompStyle.gradient[0],
            borderLeftColor: fromCompStyle.gradient[1],
            borderLeftWidth: 4
          }]}>
            <View style={styles.ticketHeader}>
              <Text style={styles.competitionFlag}>{fromCompStyle.icon}</Text>
              <View style={[styles.competitionBadge, { backgroundColor: fromCompStyle.badgeColor }]}>
                <Text style={styles.competitionBadgeText}>{fromCompStyle.badge}</Text>
              </View>
            </View>
            <Text style={styles.ticketTitle} numberOfLines={2}>{fromTitle}</Text>
            <Text style={styles.ticketLabel}>
              {isIncoming ? "Billet proposé" : "Mon billet"}
            </Text>
          </View>

          {/* Flèche d'échange */}
          <View style={styles.swapArrow}>
            <Ionicons name="swap-horizontal" size={24} color={colors.primary} />
          </View>

          {/* Billet cible */}
          <View style={[styles.ticketCard, { 
            backgroundColor: toCompStyle.gradient[0],
            borderLeftColor: toCompStyle.gradient[1],
            borderLeftWidth: 4
          }]}>
            <View style={styles.ticketHeader}>
              <Text style={styles.competitionFlag}>{toCompStyle.icon}</Text>
              <View style={[styles.competitionBadge, { backgroundColor: toCompStyle.badgeColor }]}>
                <Text style={styles.competitionBadgeText}>{toCompStyle.badge}</Text>
              </View>
            </View>
            <Text style={styles.ticketTitle} numberOfLines={2}>{toTitle}</Text>
            <Text style={styles.ticketLabel}>
              {isIncoming ? "Mon billet" : "Billet demandé"}
            </Text>
          </View>
        </View>

        {/* Message et informations */}
        <View style={styles.infoSection}>
          {item.message && (
            <View style={styles.messageContainer}>
              <Ionicons name="chatbubble-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.message} numberOfLines={3}>{safeString(item.message)}</Text>
            </View>
          )}
          <View style={styles.dateContainer}>
            <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
            <Text style={styles.date}>
              Créée le {new Date(item.createdAt).toLocaleDateString('fr-FR')}
            </Text>
          </View>
        </View>
        {myUid && (item.status === 'pending' || item.status === 'accepted') && (
          <View style={styles.actionsRow}>
            {isIncoming && item.status === 'pending' && (
              <>
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.success}]} onPress={()=>openSelectForAccept(item)}>
                  <Text style={styles.smallBtnText}>Accepter</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.error}]} onPress={()=>actOn('reject', item.id!)}>
                  <Text style={styles.smallBtnText}>Refuser</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#374151'}]} onPress={()=>openDetails(item)}>
                  <Text style={styles.smallBtnText}>Détails</Text>
                </TouchableOpacity>
              </>
            )}
            {isOutgoing && item.status === 'pending' && (
              <>
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#9E9E9E'}]} onPress={()=>actOn('cancel', item.id!)}>
                  <Text style={styles.smallBtnText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#374151'}]} onPress={()=>openDetails(item)}>
                  <Text style={styles.smallBtnText}>Détails</Text>
                </TouchableOpacity>
              </>
            )}
            {item.status === 'accepted' && (isIncoming || isOutgoing) && (
              <>
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#374151'}]} onPress={()=>openDetails(item)}>
                  <Text style={styles.smallBtnText}>Détails</Text>
                </TouchableOpacity>
                {isOutgoing && (
                  <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#9E9E9E'}]} onPress={()=>actOn('cancel', item.id!)}>
                    <Text style={styles.smallBtnText}>Annuler</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.primaryDark}]} onPress={async ()=>{
                  try { 
                    console.log(`[DEBUG][ExchangesScreen] Confirming exchange ${item.id}`);
                    const res = await (ExchangeService as any).confirmComplete?.(item.id!); 
                    if(!res?.success) {
                      showError(res?.error || 'Confirmation échouée');
                    } else {
                      console.log(`[DEBUG][ExchangesScreen] Confirmation result:`, res.request);
                      // Force la mise à jour immédiate
                      await recomputeAndDecorate();
                      // Invalidation du cache pour forcer le rechargement
                      titleCacheRef.current = {};
                      setRawVersion(v => v + 1);
                      // Message de succès si échange finalisé
                      if (res.request?.status === 'completed') {
                        showSuccess('🎉 Échange finalisé ! Les coordonnées sont maintenant visibles.');
                        // Force le rechargement des contacts pour cet échange finalisé
                        const counterpartUid = myUid === res.request.fromUserId ? res.request.toUserId : res.request.fromUserId;
                        if (counterpartUid) {
                          console.log(`[DEBUG][ExchangesScreen] Forcing contact reload for completed exchange`);
                          rawStatusRef.current[counterpartUid] = 'loading'; // Force refetch
                        }
                      } else {
                        showSuccess('✅ Votre confirmation a été enregistrée.');
                      }
                    }
                  } catch(e:any){ 
                    console.error(e); 
                    showError('Erreur confirmation'); 
                  }
                }}>
                  <Text style={styles.smallBtnText}>Je confirme l'échange</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
        {item.status === 'accepted' && (
          <View style={styles.confirmBanner}>
            <View style={styles.confirmHeader}>
              <Ionicons name="shield-checkmark" size={18} color={colors.status.accepted} />
              <Text style={styles.confirmTitle}>Confirmation en 2 étapes</Text>
            </View>
            {(() => {
              const amFrom = myUid ? (item.fromUserId === myUid) : false;
              const myDone = amFrom ? !!item.fromCompletedConfirmed : !!item.toCompletedConfirmed;
              const otherDone = amFrom ? !!item.toCompletedConfirmed : !!item.fromCompletedConfirmed;
              return (
                <>
                  <View style={styles.confirmRow}>
                    <Ionicons name={myDone ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={myDone ? colors.success : colors.textSecondary} />
                    <Text style={[styles.confirmText, myDone && styles.confirmTextDone]}>Votre confirmation {myDone ? '(confirmée)' : '(en attente)'}</Text>
                  </View>
                  <View style={styles.confirmRow}>
                    <Ionicons name={otherDone ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={otherDone ? colors.success : colors.textSecondary} />
                    <Text style={[styles.confirmText, otherDone && styles.confirmTextDone]}>Confirmation de l'autre partie {otherDone ? '(confirmée)' : '(en attente)'}</Text>
                  </View>
                  {!!item.selectedFromTicketId && (
                    <View style={styles.confirmRow}>
                      <Ionicons name="pricetag" size={16} color={colors.primaryDark} />
                      <Text style={styles.confirmText}>Billet choisi par le destinataire: <Text style={{fontWeight:'700'}}>{item.selectedFromTitle || item.selectedFromTicketId}</Text></Text>
                    </View>
                  )}
                  <Text style={styles.confirmHint}>L'échange sera finalisé automatiquement lorsque les deux auront confirmé.</Text>
                  <Text style={styles.confirmHint}>Après finalisation, vos coordonnées seront visibles l'un à l'autre.</Text>
                </>
              );
            })()}
          </View>
        )}
        {item.status === 'completed' && (
          <View style={styles.confirmBanner}>
            <View style={styles.confirmHeader}>
              <Ionicons name="checkmark-done" size={18} color={colors.success} />
              <Text style={styles.confirmTitle}>Échange finalisé - Contacts disponibles !</Text>
            </View>
            {(() => {
              const amFrom = myUid ? (item.fromUserId === myUid) : false;
              const counterpart = amFrom ? (item.toContact || null) : (item.fromContact || null);
              return (
                <View style={{marginTop:6, backgroundColor:'#e6fffb', borderRadius:8, padding:12, borderWidth:1, borderColor:'#b2f5ea'}}>
                  {/* Affichage des contacts en texte clair */}
                  <Text style={{fontSize:14, fontWeight:'700', color:'#0c4a6e', marginBottom:8}}>📞 Coordonnées de votre partenaire :</Text>
                  
                  {/* Données non-masquées (priorité) */}
                  {raw?.email && (
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
                      <Ionicons name="mail" size={16} color="#1e3a8a" />
                      <Text style={{marginLeft:8, fontSize:13, color:'#111', fontWeight:'600'}}>{raw.email}</Text>
                    </View>
                  )}
                  {raw?.phone && (
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
                      <Ionicons name="call" size={16} color="#064e3b" />
                      <Text style={{marginLeft:8, fontSize:13, color:'#111', fontWeight:'600'}}>{raw.phone}</Text>
                    </View>
                  )}
                  {raw?.whatsapp && raw.whatsapp !== raw?.phone && (
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
                      <Ionicons name="logo-whatsapp" size={16} color="#065f46" />
                      <Text style={{marginLeft:8, fontSize:13, color:'#111', fontWeight:'600'}}>{raw.whatsapp}</Text>
                    </View>
                  )}

                  {/* Fallback vers données masquées si pas de données claires */}
                  {!raw?.email && counterpart?.emailMasked && (
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
                      <Ionicons name="mail" size={16} color="#9CA3AF" />
                      <Text style={{marginLeft:8, fontSize:13, color:'#6B7280'}}>{counterpart.emailMasked} (masqué)</Text>
                    </View>
                  )}
                  {!raw?.phone && !raw?.whatsapp && counterpart?.phoneMasked && (
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
                      <Ionicons name="call" size={16} color="#9CA3AF" />
                      <Text style={{marginLeft:8, fontSize:13, color:'#6B7280'}}>{counterpart.phoneMasked} (masqué)</Text>
                    </View>
                  )}

                  {/* Messages d'état */}
                  {isRawLoading && (
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={{marginLeft:8, fontSize:12, color: colors.textSecondary}}>Chargement des coordonnées...</Text>
                    </View>
                  )}
                  {!isRawLoading && !raw?.email && !raw?.phone && !raw?.whatsapp && !counterpart?.emailMasked && !counterpart?.phoneMasked && (
                    <View>
                      <Text style={{fontSize:12, color: colors.error, fontStyle:'italic'}}>Aucune coordonnée disponible pour ce contact.</Text>
                      <Text style={{fontSize:11, color: colors.textSecondary, marginTop:4}}>💡 Encouragez votre partenaire à remplir son profil pour faciliter le contact !</Text>
                    </View>
                  )}
                  {!isRawLoading && raw?.email && (!raw?.phone && !raw?.whatsapp) && !counterpart?.phoneMasked && (
                    <View>
                      <Text style={{fontSize:12, color: colors.warning, fontStyle:'italic'}}>📱 Numéro de téléphone non renseigné par ce contact.</Text>
                      <Text style={{fontSize:11, color: colors.textSecondary, marginTop:4}}>Vous pouvez le contacter par email en attendant.</Text>
                    </View>
                  )}

                  {/* Boutons d'action rapides */}
                  <View style={{flexDirection:'row', gap: 10, marginTop: 8, flexWrap:'wrap'}}>
                    {raw?.email && (
                      <TouchableOpacity onPress={() => openEmail(raw.email)} style={[styles.qBtn, {backgroundColor:'#1e3a8a'}]}>
                        <Ionicons name="mail" size={14} color="#fff" />
                        <Text style={styles.qBtnText}>Envoyer Email</Text>
                      </TouchableOpacity>
                    )}
                    {(raw?.phone || raw?.whatsapp) && (
                      <TouchableOpacity onPress={() => openCall(raw?.phone || raw?.whatsapp)} style={[styles.qBtn, {backgroundColor:'#064e3b'}]}>
                        <Ionicons name="call" size={14} color="#fff" />
                        <Text style={styles.qBtnText}>Appeler</Text>
                      </TouchableOpacity>
                    )}
                    {(raw?.whatsapp || raw?.phone) && (
                      <TouchableOpacity onPress={() => openWhatsApp(raw?.whatsapp || raw?.phone)} style={[styles.qBtn, {backgroundColor:'#065f46'}]}>
                        <Ionicons name="logo-whatsapp" size={14} color="#fff" />
                        <Text style={styles.qBtnText}>WhatsApp</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })()}
          </View>
        )}
        
        {/* Bouton Détails toujours disponible pour les échanges terminés ou autres statuts */}
        {myUid && (isIncoming || isOutgoing) && (item.status === 'completed' || item.status === 'rejected' || item.status === 'cancelled') && (
          <View style={styles.actionsRow}>
            <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#374151'}]} onPress={()=>openDetails(item)}>
              <Text style={styles.smallBtnText}>Détails</Text>
            </TouchableOpacity>
          </View>
        )}
        
  {!myUid && <Text style={{marginTop:6,color: colors.error,fontSize:11}}>Non connecté: actions cachées</Text>}
  {myUid && !(isIncoming || isOutgoing) && <Text style={{marginTop:6,color: colors.error,fontSize:11}}>Note: cette demande ne vous appartient pas (uid: {myUid?.slice?.(0,6)}…)</Text>}
      </View>
    );
  };

  // Mode invité - incitation à se connecter
  if (!user || !myUid) {
    console.log('[ExchangesScreen] Rendering guest mode, user:', !!user, 'myUid:', !!myUid);
    try {
      return (
        <GuestPrompt
          icon="swap-horizontal-outline"
          title="Connectez-vous pour gérer vos échanges"
          subtitle="Créez un compte pour proposer et suivre vos échanges de billets"
          showFeatures={true}
          features={[
            { icon: 'swap-horizontal', text: 'Proposer des échanges' },
            { icon: 'notifications', text: 'Recevoir des notifications' },
            { icon: 'checkmark-circle', text: 'Confirmer les échanges' },
            { icon: 'star', text: 'Noter vos partenaires' },
          ]}
        />
      );
    } catch (e) {
      console.error('[ExchangesScreen] Error rendering GuestPrompt:', e);
      return (
        <View style={{flex:1, alignItems:'center', justifyContent:'center', padding:16}}>
          <Text style={{color: colors.error}}>Erreur de chargement de la page invité</Text>
        </View>
      );
    }
  }

  if (loading) {
    console.log('[ExchangesScreen] Rendering loading state');
    return (
      <View style={styles.center}> 
        <ActivityIndicator size="large" color={colors.primary} /> 
        <Text style={styles.loading}>Chargement échanges...</Text>
      </View>
    );
  }

  const sections = [
    { key: 'incoming', data: incoming },
    { key: 'outgoing', data: outgoing },
  ];

  return (
    <ExchangesRenderBoundary>
    <View style={{flex:1, backgroundColor: colors.background}}>
      <SectionList
        ref={listRef}
        sections={sections as any}
        keyExtractor={(item)=> item.id!}
        renderItem={(props)=>{
          try {
            const el = renderReq(props);
            // Inject highlight style if this is the focused item
            const item = props.item as DecoratedExchange;
            const isHighlighted = !!highlightId && item.id === highlightId;
            if (!isHighlighted) return el;
            return (
              <View style={{borderWidth:2, borderColor: colors.warning, borderRadius:12, padding:2}}>
                {el}
              </View>
            );
          } catch (e) {
            try { console.error('[ExchangesScreen] renderItem error for', (props as any)?.item?.id, e); } catch {}
            return <Text style={{color: colors.error, padding: 8}}>Erreur d'élément</Text>;
          }
        }}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeaderContainer}>
            <View style={[styles.sectionHeaderGradient, {
              backgroundColor: section.key === 'incoming' ? '#059669' : '#374151'
            }]}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderLeft}>
                  <Ionicons
                    name={section.key === 'incoming' ? 'arrow-down-circle' : 'arrow-up-circle'}
                    size={20}
                    color="white"
                  />
                  <Text style={styles.sectionHeaderTitle}>
                    {section.key === 'incoming' ? 'Demandes reçues' : 'Demandes envoyées'}
                  </Text>
                </View>
                <View style={styles.sectionCountBadge}>
                  <Text style={styles.sectionCountText}>{section.data.length}</Text>
                </View>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="swap-horizontal-outline" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>Aucune demande d'échange</Text>
            <Text style={styles.emptySubtitle}>
              Vos échanges de billets apparaîtront ici
            </Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
      />
      {/* Modal détails demande */}
      <Modal visible={detailsVisible} animationType="fade" transparent onRequestClose={()=>setDetailsVisible(false)}>
        <View style={mstyles.overlay}>
          <View style={[mstyles.card,{maxHeight:480}]}> 
            <Text style={mstyles.title}>Détails de la demande</Text>
            {detailsFor ? (
              <View style={{gap:8}}>
                {detailsLoading && (
                  <View style={{alignItems:'center', paddingVertical:8}}>
                    <ActivityIndicator color={colors.primary} />
                    <Text style={{fontSize:12,color: colors.textSecondary,marginTop:4}}>Chargement des billets…</Text>
                  </View>
                )}
                {/* Billet du demandeur */}
                <Text style={styles.reqTitle}>Billet du demandeur</Text>
                {detailsFromTicket ? (
                  <View style={{backgroundColor: colors.background, padding:10, borderRadius:8}}>
                    <Text style={{fontSize:14,fontWeight:'700',color: colors.textPrimary}}>{detailsFromTicket.title}</Text>
                    <Text style={{fontSize:12,color: colors.textSecondary, marginTop:2}}>
                      {detailsFromTicket.match.homeTeam} vs {detailsFromTicket.match.awayTeam} • {detailsFromTicket.match.competition}
                    </Text>
                    <Text style={{fontSize:12,color: colors.textSecondary, marginTop:2}}>
                      {new Date(detailsFromTicket.match.date).toLocaleDateString('fr-FR')} • {detailsFromTicket.match.stadium}
                    </Text>
                    <Text style={{fontSize:12,color: colors.textPrimary, marginTop:6}}>
                      Section {detailsFromTicket.currentSeat.section} • Rangée {detailsFromTicket.currentSeat.row} • Place {String((detailsFromTicket.currentSeat as any).number)}
                    </Text>
                    {!!detailsFromTicket.desiredSeat && (
                      <Text style={{fontSize:12,color: colors.textSecondary, marginTop:2}}>
                        Souhaite: Section {detailsFromTicket.desiredSeat.section} • Rangée {detailsFromTicket.desiredSeat.row} • Place {String((detailsFromTicket.desiredSeat as any).number)}
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text style={styles.message}>{detailsFor.selectedFromTitle || detailsFor.fromTitle || detailsFor.fromTicketId}</Text>
                )}

                <Ionicons name="swap-horizontal" size={16} color={colors.primary} style={{marginVertical:6, alignSelf:'center'}} />

                {/* Billet cible */}
                <Text style={styles.reqTitle}>Billet cible</Text>
                {detailsToTicket ? (
                  <View style={{backgroundColor: colors.background, padding:10, borderRadius:8}}>
                    <Text style={{fontSize:14,fontWeight:'700',color: colors.textPrimary}}>{detailsToTicket.title}</Text>
                    <Text style={{fontSize:12,color: colors.textSecondary, marginTop:2}}>
                      {detailsToTicket.match.homeTeam} vs {detailsToTicket.match.awayTeam} • {detailsToTicket.match.competition}
                    </Text>
                    <Text style={{fontSize:12,color: colors.textSecondary, marginTop:2}}>
                      {new Date(detailsToTicket.match.date).toLocaleDateString('fr-FR')} • {detailsToTicket.match.stadium}
                    </Text>
                    <Text style={{fontSize:12,color: colors.textPrimary, marginTop:6}}>
                      Section {detailsToTicket.currentSeat.section} • Rangée {detailsToTicket.currentSeat.row} • Place {String((detailsToTicket.currentSeat as any).number)}
                    </Text>
                    {!!detailsToTicket.desiredSeat && (
                      <Text style={{fontSize:12,color: colors.textSecondary, marginTop:2}}>
                        Souhaite: Section {detailsToTicket.desiredSeat.section} • Rangée {detailsToTicket.desiredSeat.row} • Place {String((detailsToTicket.desiredSeat as any).number)}
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text style={styles.message}>{detailsFor.toTitle || detailsFor.toTicketId}</Text>
                )}
                {!!detailsFor.message && (
                  <>
                    <Text style={styles.reqTitle}>Message du demandeur</Text>
                    <View style={{backgroundColor: colors.background,padding:10,borderRadius:8}}>
                      <Text style={{fontSize:13,color: colors.textSecondary}}>{detailsFor.message}</Text>
                    </View>
                  </>
                )}
                <Text style={styles.date}>Créée le {new Date(detailsFor.createdAt).toLocaleDateString('fr-FR')}</Text>
                <View style={{flexDirection:'row', gap: 12, marginTop: 6}}>
                  <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.status.cancelled}]} onPress={()=>setDetailsVisible(false)}>
                    <Text style={styles.smallBtnText}>Fermer</Text>
                  </TouchableOpacity>
                  {detailsFor.toUserId === myUid && detailsFor.status==='pending' && (
                    <>
                      <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.success}]} onPress={()=>{ setDetailsVisible(false); openSelectForAccept(detailsFor); }}>
                        <Text style={styles.smallBtnText}>Accepter</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.error}]} onPress={()=>{ setDetailsVisible(false); actOn('reject', detailsFor.id!); }}>
                        <Text style={styles.smallBtnText}>Refuser</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
      {/* Modal de sélection du billet du demandeur */}
      <Modal visible={selectVisible} animationType="slide" transparent onRequestClose={()=>setSelectVisible(false)}>
        <View style={mstyles.overlay}>
          <View style={mstyles.card}>
            <Text style={mstyles.title}>Choisir le billet du demandeur</Text>
            <ScrollView style={{maxHeight: 320}}>
              {requesterActiveTickets.map(t => (
                <TouchableOpacity key={t.id} style={[mstyles.option, selectedFromId===t.id && mstyles.optionSelected]} onPress={()=>setSelectedFromId(t.id!)}>
                  <View style={{flex:1}}>
                    <Text style={mstyles.optTitle}>{t.title}</Text>
                    <Text style={mstyles.optSub}>{t.match.homeTeam} vs {t.match.awayTeam}</Text>
                    <Text style={mstyles.optSub}>Section {t.currentSeat.section} • Rangée {t.currentSeat.row} • Place {String((t.currentSeat as any).number)}</Text>
                  </View>
                  <View style={[mstyles.radio, selectedFromId===t.id && mstyles.radioSel]} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{flexDirection:'row', gap: 12, marginTop: 10}}>
              <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.status.cancelled}]} onPress={()=>setSelectVisible(false)}>
                <Text style={styles.smallBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.smallBtn, {backgroundColor: colors.success, opacity: selectedFromId?1:0.5}]} disabled={!selectedFromId} onPress={confirmAcceptWithSelection}>
                <Text style={styles.smallBtnText}>Confirmer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
    </ExchangesRenderBoundary>
  );
};

const styles = StyleSheet.create({
  center:{flex:1,alignItems:'center',justifyContent:'center',padding:24},
  loading:{marginTop:8,color: colors.textSecondary},
  list:{padding:16},
  sectionTitle:{fontSize:18,fontWeight:'700',marginVertical:12,color: colors.textPrimary},
  // En-têtes de sections améliorés
  sectionHeaderContainer:{
    marginTop:16,
    marginBottom:8,
    marginHorizontal:-16
  },
  sectionHeaderGradient:{
    paddingHorizontal:16,
    paddingVertical:12
  },
  sectionHeader:{
    flexDirection:'row',
    alignItems:'center',
    justifyContent:'space-between'
  },
  sectionHeaderLeft:{
    flexDirection:'row',
    alignItems:'center',
    gap:10
  },
  sectionHeaderTitle:{
    fontSize:16,
    fontWeight:'700',
    color:'white'
  },
  sectionCountBadge:{
    backgroundColor:'rgba(255,255,255,0.2)',
    borderRadius:12,
    paddingHorizontal:10,
    paddingVertical:4
  },
  sectionCountText:{
    fontSize:12,
    color:'white',
    fontWeight:'700'
  },
  
  // Anciens styles conservés pour compatibilité
  countBadge:{backgroundColor: colors.border,borderRadius:10,paddingHorizontal:8,paddingVertical:2},
  countBadgeText:{fontSize:12,color: colors.textPrimary,fontWeight:'700'},
  empty:{fontSize:14,color: colors.textSecondary,marginBottom:12},
  emptyContainer:{
    alignItems:'center',
    justifyContent:'center',
    padding:40,
    marginTop:40
  },
  emptyTitle:{
    fontSize:16,
    fontWeight:'600',
    color: colors.textPrimary,
    marginTop:16,
    textAlign:'center'
  },
  emptySubtitle:{
    fontSize:14,
    color: colors.textSecondary,
    marginTop:8,
    textAlign:'center',
    lineHeight:20
  },
  
  // Carte d'échange améliorée
  reqCard:{
    backgroundColor: colors.surface,
    padding:16,
    borderRadius:12,
    marginBottom:16,
    shadowColor:'#000',
    shadowOpacity:0.08,
    shadowOffset:{width:0,height:3},
    shadowRadius:6,
    elevation:3
  },
  
  // En-tête de l'échange
  exchangeHeader:{
    flexDirection:'row',
    justifyContent:'space-between',
    alignItems:'center',
    marginBottom:16
  },
  exchangeTypeContainer:{
    flexDirection:'row',
    alignItems:'center',
    gap:8
  },
  exchangeType:{
    fontSize:14,
    fontWeight:'600',
    color: colors.textPrimary
  },
  
  // Section des billets
  ticketsSection:{
    flexDirection:'row',
    alignItems:'center',
    gap:12
  },
  ticketCard:{
    flex:1,
    padding:12,
    borderRadius:10,
    minHeight:90
  },
  ticketHeader:{
    flexDirection:'row',
    justifyContent:'space-between',
    alignItems:'center',
    marginBottom:8
  },
  competitionFlag:{
    fontSize:18
  },
  competitionBadge:{
    paddingHorizontal:8,
    paddingVertical:2,
    borderRadius:8
  },
  competitionBadgeText:{
    fontSize:10,
    fontWeight:'700',
    color:'#000'
  },
  ticketTitle:{
    fontSize:13,
    fontWeight:'700',
    color:'white',
    marginBottom:4,
    lineHeight:16
  },
  ticketLabel:{
    fontSize:10,
    color:'rgba(255,255,255,0.8)',
    fontWeight:'500'
  },
  swapArrow:{
    alignItems:'center',
    justifyContent:'center',
    width:40,
    height:40,
    borderRadius:20,
    backgroundColor: colors.background
  },
  
  // Section des informations
  infoSection:{
    marginTop:12,
    gap:8
  },
  messageContainer:{
    flexDirection:'row',
    alignItems:'flex-start',
    gap:8,
    padding:10,
    backgroundColor: colors.background,
    borderRadius:8
  },
  dateContainer:{
    flexDirection:'row',
    alignItems:'center',
    gap:6
  },
  
  // Styles existants adaptés
  rowBetween:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},
  reqTitle:{fontSize:14,fontWeight:'600',color: colors.textPrimary},
  statusBadge:{paddingHorizontal:12,paddingVertical:6,borderRadius:16},
  statusText:{color:'white',fontSize:11,fontWeight:'700',textTransform:'uppercase'},
  message:{flex:1,fontSize:12,color: colors.textSecondary,lineHeight:16},
  date:{fontSize:11,color: colors.textSecondary}
  ,actionsRow:{flexDirection:'row',marginTop:16,gap:10,flexWrap:'wrap'}
  ,smallBtn:{paddingVertical:10,paddingHorizontal:16,borderRadius:8,minWidth:80,alignItems:'center'}
  ,smallBtnText:{color:'white',fontSize:12,fontWeight:'600'}
  ,confirmBanner:{marginTop:12,backgroundColor:'#f0f9ff',borderRadius:12,padding:14,borderWidth:1,borderColor:'#bae6fd'}
  ,confirmHeader:{flexDirection:'row',alignItems:'center',marginBottom:10}
  ,confirmTitle:{fontSize:14,fontWeight:'700',color: colors.info,marginLeft:8}
  ,confirmRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:5}
  ,confirmText:{fontSize:12,color: colors.textSecondary}
  ,confirmTextDone:{color: colors.success,fontWeight:'700'}
  ,confirmHint:{marginTop:8,fontSize:11,color: colors.textSecondary,lineHeight:15}
  ,qBtn:{flexDirection:'row',alignItems:'center',paddingVertical:10,paddingHorizontal:14,borderRadius:10}
  ,qBtnText:{color:'#fff',fontSize:12,fontWeight:'700',marginLeft:8}
});

export default ExchangesScreen;

const mstyles = StyleSheet.create({
  overlay:{flex:1,backgroundColor:'rgba(0,0,0,0.35)',justifyContent:'flex-end'},
  card:{backgroundColor: colors.surface,padding:16,borderTopLeftRadius:16,borderTopRightRadius:16,shadowColor:'#000',shadowOpacity:0.2,shadowRadius:8,elevation:8},
  title:{fontSize:18,fontWeight:'700',color: colors.textPrimary,marginBottom:8},
  option:{flexDirection:'row',alignItems:'center',paddingVertical:12,paddingHorizontal:8,borderRadius:10,backgroundColor: colors.background,marginBottom:8},
  optionSelected:{borderWidth:2,borderColor: colors.primary,backgroundColor:'#eef6ff'},
  optTitle:{fontSize:15,fontWeight:'700',color: colors.textPrimary},
  optSub:{fontSize:12,color: colors.textSecondary,marginTop:2},
  radio:{width:18,height:18,borderRadius:9,borderWidth:2,borderColor: colors.textSecondary,backgroundColor: colors.surface,marginLeft:12},
  radioSel:{borderColor: colors.primary,backgroundColor: colors.primary}
});
