import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  Modal,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { useAuth } from '../../hooks/useAuth';
import { useGlobalToast } from '../../contexts/ToastContext';
import { TicketService } from '../../services/ticketService';
import { ExchangeService } from '../../services/exchangeService';
import { firestore } from '../../services/firebase';
import { Ticket as TicketType } from '../../types';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { colors } from '../../theme';

type TicketDetailsRouteProp = RouteProp<RootStackParamList, 'TicketDetails'>;

const TicketDetailsScreenV2 = () => {
  const route = useRoute<TicketDetailsRouteProp>();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { showSuccess, showError } = useGlobalToast();
  
  const [ticket, setTicket] = useState<TicketType | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentExchangeId, setCurrentExchangeId] = useState<string | null>(null);
  const [currentExchangeStatus, setCurrentExchangeStatus] = useState<string | null>(null);
  const [fromConfirmed, setFromConfirmed] = useState<boolean>(false);
  const [toConfirmed, setToConfirmed] = useState<boolean>(false);
  const [contactRequested, setContactRequested] = useState(false);
  const [contactShared, setContactShared] = useState(false);
  const [counterpartContact, setCounterpartContact] = useState<{ emailMasked?: string; phoneMasked?: string; whatsappMasked?: string } | null>(null);
  const [selectFromVisible, setSelectFromVisible] = useState(false);
  const [myActiveTickets, setMyActiveTickets] = useState<TicketType[]>([]);
  const [selectedFromId, setSelectedFromId] = useState<string | null>(null);
  const [requestMessage, setRequestMessage] = useState<string>('');
  const [openingExchangeSelector, setOpeningExchangeSelector] = useState<boolean>(false);
  const [exchangeFromUserId, setExchangeFromUserId] = useState<string | null>(null);
  const [exchangeToUserId, setExchangeToUserId] = useState<string | null>(null);
  const [selectedFromTicketId, setSelectedFromTicketId] = useState<string | null>(null);
  const [selectedFromTitle, setSelectedFromTitle] = useState<string | null>(null);
  const [counterpartRawContact, setCounterpartRawContact] = useState<{ email?: string; phone?: string; whatsapp?: string } | null>(null);
  const lastDocUpdateAtRef = React.useRef<number>(0);
  
  const { ticketId } = route.params;
  const myUid = (user as any)?.uid || (user as any)?.id || null;

  useEffect(() => {
    loadTicketDetails();
  }, [ticketId]);

  const loadTicketDetails = async () => {
    try {
      setLoading(true);
      const ticketData = await TicketService.getTicketById(ticketId);
      if (ticketData && ticketData.id) {
        setTicket({
          id: ticketData.id!,
          userId: ticketData.userId,
          userName: ticketData.userName,
          userRating: ticketData.userRating,
          title: ticketData.title,
          description: ticketData.description,
          match: {
            homeTeam: ticketData.match.homeTeam,
            awayTeam: ticketData.match.awayTeam,
            date: ticketData.match.date,
            stadium: ticketData.match.stadium,
            competition: ticketData.match.competition
          },
          currentSeat: {
            section: ticketData.currentSeat.section,
            row: ticketData.currentSeat.row,
            number: String(ticketData.currentSeat.number)
          },
          desiredSeat: ticketData.desiredSeat ? {
            section: ticketData.desiredSeat.section,
            row: ticketData.desiredSeat.row,
            number: String(ticketData.desiredSeat.number)
          } : undefined,
          images: ticketData.images,
          status: ticketData.status === 'completed' ? 'exchanged' : (ticketData.status as any),
          category: ticketData.category as any,
          preferences: {
            exchangeType: 'any',
            proximity: 'any'
          },
          createdAt: ticketData.createdAt,
          updatedAt: ticketData.updatedAt,
          expiresAt: ticketData.expiresAt
        });

        try {
          if (myUid && ticketData.userId !== myUid) {
            const myTicketsRes = await TicketService.getMyTickets();
            if (myTicketsRes.success && myTicketsRes.tickets?.length) {
              const myActives = myTicketsRes.tickets.filter(t => t.status === 'active');
              let found: any = null;
              for (const t of myActives) {
                if (!t?.id) continue;
                const ex = await (ExchangeService as any).findOpenRequestBetween?.(t.id, ticketData.id);
                if (ex?.success && ex.request) { found = ex.request; break; }
              }
              if (found?.id) {
                setCurrentExchangeId(found.id);
                setCurrentExchangeStatus(found.status);
                setExchangeFromUserId(found.fromUserId || null);
                setExchangeToUserId(found.toUserId || null);
                setFromConfirmed(!!found.fromCompletedConfirmed);
                setToConfirmed(!!found.toCompletedConfirmed);
                setSelectedFromTicketId(found.selectedFromTicketId || null);
                if (found.fromContactRequested) setContactRequested(true);
                const amFromInit = myUid ? found.fromUserId === myUid : false;
                const ccInit = amFromInit ? (found.toContact || null) : (found.fromContact || null);
                setCounterpartContact(ccInit);
                setContactShared(!!ccInit);
              } else {
                setCurrentExchangeId(null);
                setCurrentExchangeStatus(null);
                setExchangeFromUserId(null);
                setExchangeToUserId(null);
                setFromConfirmed(false);
                setToConfirmed(false);
                setSelectedFromTicketId(null);
                setCounterpartContact(null);
                setContactShared(false);
              }
            }
          }
        } catch (e) {
          console.log('Lookup exchange existant échoué:', e);
        }
      } else {
        setTicket(null);
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement du billet:', error);
      showError('❌ Impossible de charger les détails du billet');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let unsubs: Array<() => void> = [];
    (async () => {
      try {
        if (!myUid || !ticket?.id) return;
        if (ticket.userId === myUid) {
          const base = firestore.collection('exchangeRequests').where('toTicketId', '==', ticket.id);
          const attach = () => {
            try {
              const unsub = base.orderBy('updatedAt', 'desc').limit(1).onSnapshot({
                next: (snap) => {
                  const d = snap.docs[0];
                  if (!d) return;
                  const data: any = d.data();
                  const mapped = {
                    id: d.id,
                    ...data,
                    status: (data.status || 'pending').toLowerCase(),
                    createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt,
                    updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : data.updatedAt,
                  };
                  const chosenUpdatedAt = mapped.updatedAt ? new Date(mapped.updatedAt).getTime() : 0;
                  if (lastDocUpdateAtRef.current && chosenUpdatedAt && chosenUpdatedAt < lastDocUpdateAtRef.current) {
                    return;
                  }
                  setCurrentExchangeId(mapped.id || null);
                  setCurrentExchangeStatus(mapped.status || null);
                  setContactRequested(!!(mapped.fromContactRequested || mapped.toContactRequested));
                  setFromConfirmed(!!mapped.fromCompletedConfirmed);
                  setToConfirmed(!!mapped.toCompletedConfirmed);
                  setExchangeFromUserId(mapped.fromUserId || null);
                  setExchangeToUserId(mapped.toUserId || null);
                  setSelectedFromTicketId(mapped.selectedFromTicketId || null);
                  const cc = mapped.fromContact || null;
                  setCounterpartContact(cc);
                  setContactShared(!!cc);
                },
                error: (err) => {
                  if (err?.message?.includes('index') || err?.code === 'failed-precondition') {
                    const unsub2 = base.onSnapshot((snap2) => {
                      const ts = (v: any) => {
                        try {
                          if (!v) return 0;
                          if (typeof v.toMillis === 'function') return v.toMillis();
                          if (v.toDate && typeof v.toDate === 'function') return v.toDate().getTime();
                          return Number(v) || 0;
                        } catch { return 0; }
                      };
                      const docs = [...snap2.docs].sort((a,b) => {
                        const au = ts((a.data() as any)?.updatedAt);
                        const bu = ts((b.data() as any)?.updatedAt);
                        return bu - au;
                      });
                      const d2 = docs[0];
                      if (!d2) return;
                      const data2: any = d2.data();
                      const mapped2 = {
                        id: d2.id,
                        ...data2,
                        status: (data2.status || 'pending').toLowerCase(),
                        createdAt: data2.createdAt?.toDate ? data2.createdAt.toDate() : data2.createdAt,
                        updatedAt: data2.updatedAt?.toDate ? data2.updatedAt.toDate() : data2.updatedAt,
                      };
                      setCurrentExchangeId(mapped2.id || null);
                      setCurrentExchangeStatus(mapped2.status || null);
                      setContactRequested(!!(mapped2.fromContactRequested || mapped2.toContactRequested));
                      setFromConfirmed(!!mapped2.fromCompletedConfirmed);
                      setToConfirmed(!!mapped2.toCompletedConfirmed);
                      setExchangeFromUserId(mapped2.fromUserId || null);
                      setExchangeToUserId(mapped2.toUserId || null);
                      setSelectedFromTicketId(mapped2.selectedFromTicketId || null);
                      const cc2 = mapped2.fromContact || null;
                      setCounterpartContact(cc2);
                      setContactShared(!!cc2);
                    });
                    unsubs.push(unsub2);
                  }
                }
              });
              unsubs.push(unsub);
            } catch {}
          };
          attach();
          return;
        }

        const myTicketsRes = await TicketService.getMyTickets();
        if (!myTicketsRes.success || !myTicketsRes.tickets) return;
        const myActives = myTicketsRes.tickets.filter(t => t.status === 'active' && t.id !== ticket.id);
        if (!myActives.length) return;

        const latestByKey: Record<string, any> = {};
        const recompute = () => {
          const all = Object.values(latestByKey).filter(Boolean) as any[];
          if (!all.length) return;
          const pick = (a: any, b: any) => {
            const au = a?.updatedAt ? new Date(a.updatedAt).getTime() : 0;
            const bu = b?.updatedAt ? new Date(b.updatedAt).getTime() : 0;
            return au >= bu ? a : b;
          };
          const chosen = all.reduce((acc, cur) => acc ? pick(acc, cur) : cur, null as any);
          if (chosen) {
            const chosenUpdatedAt = chosen.updatedAt ? new Date(chosen.updatedAt).getTime() : 0;
            if (lastDocUpdateAtRef.current && chosenUpdatedAt && chosenUpdatedAt < lastDocUpdateAtRef.current) return;
            setCurrentExchangeId(chosen.id || null);
            setCurrentExchangeStatus(chosen.status || null);
            setContactRequested(!!(chosen.fromContactRequested || chosen.toContactRequested));
            setFromConfirmed(!!chosen.fromCompletedConfirmed);
            setToConfirmed(!!chosen.toCompletedConfirmed);
            setExchangeFromUserId(chosen.fromUserId || null);
            setExchangeToUserId(chosen.toUserId || null);
            setSelectedFromTicketId(chosen.selectedFromTicketId || null);
            const amFromAgg = myUid ? chosen.fromUserId === myUid : false;
            const ccAgg = amFromAgg ? (chosen.toContact || null) : (chosen.fromContact || null);
            setCounterpartContact(ccAgg);
            setContactShared(!!ccAgg);
          }
        };

        for (const t of myActives) {
          const key = String(t.id);
          const unsub = (ExchangeService as any).subscribeRequestBetween?.(key, ticket.id, (req: any) => {
            latestByKey[key] = req || null;
            recompute();
          });
          if (unsub) unsubs.push(unsub);
        }
      } catch (e) { /* noop */ }
    })();
    return () => { unsubs.forEach(u => { try { u(); } catch {} }); };
  }, [myUid, ticket?.id, ticket?.userId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!selectedFromTicketId) { setSelectedFromTitle(null); return; }
      try {
        const t = await TicketService.getTicketById(selectedFromTicketId);
        if (cancelled) return;
        if (t) {
          const fallback = t.title || `${t.match?.homeTeam} vs ${t.match?.awayTeam}`;
          setSelectedFromTitle(fallback || selectedFromTicketId);
        } else {
          setSelectedFromTitle(selectedFromTicketId);
        }
      } catch {
        if (!cancelled) setSelectedFromTitle(selectedFromTicketId);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedFromTicketId]);

  useEffect(() => {
    if (!currentExchangeId) return;
    const unsub = (ExchangeService as any).subscribeById?.(currentExchangeId, (req: any) => {
      if (req) {
        const status = (req.status || '').toLowerCase();
        const fromC = !!req.fromCompletedConfirmed;
        const toC = !!req.toCompletedConfirmed;
        const u = req.updatedAt ? new Date(req.updatedAt).getTime() : Date.now();
        lastDocUpdateAtRef.current = Math.max(lastDocUpdateAtRef.current || 0, u);
        setCurrentExchangeStatus(status || null);
        setFromConfirmed(fromC);
        setToConfirmed(toC);
        setExchangeFromUserId(req.fromUserId || null);
        setExchangeToUserId(req.toUserId || null);
        setSelectedFromTicketId(req.selectedFromTicketId || null);
        const amFromDoc = myUid ? req.fromUserId === myUid : false;
        const ccDoc = amFromDoc ? (req.toContact || null) : (req.fromContact || null);
        setCounterpartContact(ccDoc);
        setContactShared(!!ccDoc);
        if (fromC && toC && status !== 'completed') {
          setCurrentExchangeStatus('completed');
        }
        if (req.selectedFromTicketId && req.selectedFromTicketId !== selectedFromTicketId) {
          setSelectedFromTitle(null);
        }
      } else {
        setCurrentExchangeId(null);
        setCurrentExchangeStatus(null);
        setFromConfirmed(false);
        setToConfirmed(false);
        setExchangeFromUserId(null);
        setExchangeToUserId(null);
        setSelectedFromTicketId(null);
        setSelectedFromTitle(null);
        setCounterpartContact(null);
        setContactShared(false);
      }
    });
    return () => { if (unsub) unsub(); };
  }, [currentExchangeId, selectedFromTicketId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (currentExchangeStatus !== 'completed' || !myUid || !exchangeFromUserId || !exchangeToUserId) {
          if (!cancelled) setCounterpartRawContact(null);
          return;
        }
        const counterpartUid = myUid === exchangeFromUserId ? exchangeToUserId : exchangeFromUserId;
        if (!counterpartUid) { if (!cancelled) setCounterpartRawContact(null); return; }
        const snap = await firestore.collection('users').doc(counterpartUid).get();
        if (!snap.exists) { if (!cancelled) setCounterpartRawContact(null); return; }
        const data: any = snap.data() || {};
        const raw = {
          email: data.email || undefined,
          phone: data.phone || undefined,
          whatsapp: data.whatsapp || undefined,
        };
        Object.keys(raw).forEach(k => { if ((raw as any)[k] === undefined || (raw as any)[k] === null || String((raw as any)[k]).trim() === '') delete (raw as any)[k]; });
        if (!cancelled) setCounterpartRawContact(Object.keys(raw).length ? raw : null);
      } catch (e) {
        if (!cancelled) setCounterpartRawContact(null);
      }
    })();
    return () => { cancelled = true; };
  }, [currentExchangeStatus, myUid, exchangeFromUserId, exchangeToUserId]);

  const openEmail = async (email?: string) => {
    if (!email) { showError('Adresse e-mail indisponible'); return; }
    try { await Linking.openURL(`mailto:${email}`); } catch { showError("Impossible d'ouvrir l'e-mail"); }
  };
  const openCall = async (phone?: string) => {
    if (!phone) { showError('Numéro de téléphone indisponible'); return; }
    try { await Linking.openURL(`tel:${phone}`); } catch { showError("Impossible de lancer l'appel"); }
  };
  const openWhatsApp = async (phone?: string | null, whatsapp?: string | null) => {
    const number = (whatsapp || phone || '').replace(/[^+\d]/g, '');
    if (!number) { showError('Numéro WhatsApp indisponible'); return; }
    try {
      const scheme = `whatsapp://send?phone=${number}`;
      const can = await Linking.canOpenURL('whatsapp://send');
      if (can) await Linking.openURL(scheme); else await Linking.openURL(`https://wa.me/${number}`);
    } catch { showError("Impossible d'ouvrir WhatsApp"); }
  };

  const handleExchangeRequest = () => {
    if (!ticket) return;
    if (!myUid) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour demander un échange.');
      return;
    }
    if (ticket.userId === myUid) {
      Alert.alert('Information', 'Vous ne pouvez pas faire une demande d\'échange sur votre propre billet');
      return;
    }
    if (ticket.category === 'giveaway') {
      Alert.alert('Information', 'Ce billet est proposé en don, pas en échange');
      return;
    }
    (async () => {
      try {
        setOpeningExchangeSelector(true);
        const res = await TicketService.getMyTickets();
        if (!res.success) { showError(res.error || 'Impossible de charger vos billets'); return; }
        const all = res.tickets || [];
        const candidates = all.filter(t => t.status === 'active' && t.id !== ticket.id);
        if (!candidates.length) {
          showError('Aucun de vos tickets actifs à proposer');
          return;
        }
        setMyActiveTickets(candidates as any);
        setSelectedFromId(candidates[0]?.id || null);
        setSelectFromVisible(true);
      } catch (e:any) {
        console.error('Chargement tickets pour échange échoué', e);
        showError('Impossible de charger vos billets');
      } finally {
        setOpeningExchangeSelector(false);
      }
    })();
  };

  const confirmCreateExchange = async (fromTicketId: string) => {
    if (!ticket) return;
    try {
      const message = requestMessage?.trim() || undefined;
      const res = await ExchangeService.createRequest(fromTicketId, ticket.id!, message);
      if (res.success && res.request?.id) {
        setCurrentExchangeId(res.request.id);
        showSuccess('Demande envoyée ✅');
      } else {
        showError(res.error || 'Erreur envoi demande');
      }
    } catch (e:any) {
      console.error('Erreur envoi demande échange', e);
      showError('Erreur interne demande');
    } finally {
      setSelectFromVisible(false);
      setRequestMessage('');
    }
  };

  const handleRequestContact = async () => {
    if (!currentExchangeId) {
      showError('Aucune demande d\'échange active');
      return;
    }
    try {
      await (ExchangeService as any).requestContact?.(currentExchangeId);
      setContactRequested(true);
      showSuccess('Demande de contact envoyée');
    } catch (e:any) {
      console.error('Erreur requestContact', e);
      showError('Erreur demande contact');
    }
  };

  const handleShareContact = async () => {
    if (!currentExchangeId) {
      showError('Aucune demande d\'échange active');
      return;
    }
    Alert.alert(
      'Partager vos coordonnées',
      'Confirmez le partage (email masqué).',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Partager', onPress: async () => {
          try {
            const email = user?.email;
            await (ExchangeService as any).shareContact?.(currentExchangeId, { email });
            setContactShared(true);
            showSuccess('Coordonnées partagées (masquées)');
          } catch(e:any){
            console.error('Erreur shareContact', e);
            showError('Erreur partage contact');
          }
        }}
      ]
    );
  };

  const handleReport = () => {
    Alert.alert(
      'Signaler ce billet',
      'Pourquoi voulez-vous signaler ce billet ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Contenu inapproprié', onPress: () => showSuccess('Signalement envoyé') },
        { text: 'Billet suspect', onPress: () => showSuccess('Signalement envoyé') },
        { text: 'Autre', onPress: () => showSuccess('Signalement envoyé') }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'active') return colors.success;
    if (s === 'completed' || s === 'exchanged') return colors.primary;
    if (s === 'expired' || s === 'cancelled') return colors.status.cancelled;
    return colors.status.cancelled;
  };

  const getStatusText = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'active') return 'Disponible';
    if (s === 'completed' || s === 'exchanged') return 'Échangé';
    if (s === 'expired') return 'Expiré';
    if (s === 'cancelled') return 'Annulé';
    return 'Indisponible';
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle" size={64} color={colors.border} />
        <Text style={styles.errorText}>Billet introuvable</Text>
      </View>
    );
  }

  const isOwner = myUid === ticket.userId;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{ticket.title}</Text>
        <View style={[
          styles.statusBadge,
          { backgroundColor: getStatusColor(ticket.status) }
        ]}>
          <Text style={styles.statusText}>
            {getStatusText(ticket.status)}
          </Text>
        </View>
      </View>

      {/* Badge catégorie masqué: app dédiée à l'échange */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📅 Informations du match</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Match :</Text>
            <Text style={styles.infoValue}>{ticket.match.homeTeam} vs {ticket.match.awayTeam}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Stade :</Text>
            <Text style={styles.infoValue}>{ticket.match.stadium}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Date :</Text>
            <Text style={styles.infoValue}>
              {new Date(ticket.match.date).toLocaleDateString('fr-FR', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Compétition :</Text>
            <Text style={styles.infoValue}>{ticket.match.competition}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎫 Place proposée</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Section :</Text>
            <Text style={styles.infoValue}>{ticket.currentSeat.section}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Rangée :</Text>
            <Text style={styles.infoValue}>{ticket.currentSeat.row}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Siège :</Text>
            <Text style={styles.infoValue}>{ticket.currentSeat.number}</Text>
          </View>
        </View>
      </View>

      {ticket.desiredSeat && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔄 Place souhaitée en échange</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Section :</Text>
              <Text style={styles.infoValue}>{ticket.desiredSeat.section}</Text>
            </View>
            {ticket.desiredSeat.row && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Rangée :</Text>
                <Text style={styles.infoValue}>{ticket.desiredSeat.row}</Text>
              </View>
            )}
            {ticket.desiredSeat.number && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Siège :</Text>
                <Text style={styles.infoValue}>{ticket.desiredSeat.number}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {ticket.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Description</Text>
          <View style={styles.infoCard}>
            <Text style={styles.descriptionText}>{ticket.description}</Text>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👤 Propriétaire</Text>
        <View style={styles.infoCard}>
          <View style={styles.userInfo}>
            <View style={styles.userAvatar}>
              <Ionicons name="person" size={32} color={colors.primary} />
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{ticket.userName}</Text>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.ratingText}>{typeof ticket.userRating === 'number' ? ticket.userRating.toFixed(1) : '5.0'}/5</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {!isOwner && ticket.status === 'active' && (
        <View style={styles.actionsSection}>
          {ticket.category === 'exchange' && (
            <TouchableOpacity
              style={[styles.secondaryButton, openingExchangeSelector && { opacity: 0.6 }]}
              onPress={handleExchangeRequest}
              disabled={openingExchangeSelector}
            >
              {openingExchangeSelector ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
              )}
              <Text style={styles.secondaryButtonText}>
                {openingExchangeSelector ? 'Ouverture…' : "Demander l'échange"}
              </Text>
            </TouchableOpacity>
          )}

          {currentExchangeId && (
            <View style={styles.contactActions}>
              <View style={styles.exchangeStatusRow}>
                <Ionicons name="time" size={16} color={colors.textSecondary} />
                <Text style={styles.exchangeStatusText}>Statut échange: {currentExchangeStatus || '...'}</Text>
                {currentExchangeStatus === 'pending' && (
                  <TouchableOpacity onPress={async ()=>{ 
                    if (!currentExchangeId) return; 
                    try { 
                      const res = await ExchangeService.cancel(currentExchangeId); 
                      if(!res.success) {
                        showError(res.error || 'Annulation échouée'); 
                      } else {
                        setCurrentExchangeStatus('cancelled');
                        setFromConfirmed(false);
                        setToConfirmed(false);
                        setSelectedFromTicketId(null);
                        setSelectedFromTitle(null);
                      }
                    } catch(e:any){ console.error(e); showError('Erreur annulation'); } }}>
                    <Text style={styles.cancelLink}>Annuler</Text>
                  </TouchableOpacity>
                )}
                {currentExchangeStatus === 'accepted' && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <TouchableOpacity onPress={async ()=>{ 
                      if (!currentExchangeId) return; 
                      try {
                        const res = await (ExchangeService as any).confirmComplete?.(currentExchangeId);
                        if(!res?.success) {
                          showError(res?.error || 'Confirmation échouée');
                        } else {
                          showSuccess('Confirmation enregistrée');
                        }
                      } catch(e:any){ console.error(e); showError('Erreur confirmation'); } }}>
                      <Text style={styles.cancelLink}>Je confirme l'échange</Text>
                    </TouchableOpacity>
                    {exchangeFromUserId && myUid && exchangeFromUserId === myUid && (
                      <TouchableOpacity onPress={async ()=>{ 
                        if (!currentExchangeId) return; 
                        try { 
                          const res = await ExchangeService.cancel(currentExchangeId); 
                          if(!res.success) {
                            showError(res.error || 'Annulation échouée'); 
                          } else {
                            setCurrentExchangeStatus('cancelled');
                            setFromConfirmed(false);
                            setToConfirmed(false);
                            setSelectedFromTicketId(null);
                            setSelectedFromTitle(null);
                          }
                        } catch(e:any){ console.error(e); showError('Erreur annulation'); } }}>
                        <Text style={styles.cancelLink}>Annuler</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
              {(currentExchangeStatus === 'accepted' || currentExchangeStatus === 'completed') && (
                <View style={styles.confirmBanner}>
                  <View style={styles.confirmHeader}>
                    <Ionicons name="shield-checkmark" size={18} color={colors.status.accepted} />
                    <Text style={styles.confirmTitle}>{currentExchangeStatus === 'completed' ? "Échange finalisé" : "Confirmation en 2 étapes"}</Text>
                  </View>
                  {(() => {
                    const amFrom = exchangeFromUserId && myUid ? exchangeFromUserId === myUid : false;
                    const myDone = amFrom ? fromConfirmed : toConfirmed;
                    const otherDone = amFrom ? toConfirmed : fromConfirmed;
                    return (
                      <>
                        <View style={[styles.confirmStep, myDone && styles.confirmStepDone]}>
                          <Ionicons name={myDone ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={myDone ? colors.success : colors.textSecondary} />
                          <Text style={[styles.confirmStepText, myDone && styles.confirmStepTextDone]}>Votre confirmation {myDone ? '(confirmée)' : '(en attente)'}</Text>
                        </View>
                        <View style={[styles.confirmStep, otherDone && styles.confirmStepDone]}>
                          <Ionicons name={otherDone ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={otherDone ? colors.success : colors.textSecondary} />
                          <Text style={[styles.confirmStepText, otherDone && styles.confirmStepTextDone]}>Confirmation de l'autre partie {otherDone ? '(confirmée)' : '(en attente)'}</Text>
                        </View>
                        {!!selectedFromTicketId && (
                          <View style={styles.confirmStep}>
                            <Ionicons name="pricetag" size={16} color={colors.info} />
                            <Text style={styles.confirmStepText}>Billet choisi par le destinataire: <Text style={{fontWeight:'700'}}>{selectedFromTitle || selectedFromTicketId}</Text></Text>
                          </View>
                        )}
                        {currentExchangeStatus === 'completed' && counterpartRawContact && (
                          <View style={{flexDirection:'row', gap: 10, marginTop: 8, flexWrap:'wrap'}}>
                            {counterpartRawContact.email && (
                              <TouchableOpacity onPress={() => openEmail(counterpartRawContact.email)} style={[styles.contactQuickBtn, {backgroundColor: colors.primaryDark}]}>
                                <Ionicons name="mail" size={14} color="#fff" />
                                <Text style={styles.contactQuickBtnText}>Email</Text>
                              </TouchableOpacity>
                            )}
                            {(counterpartRawContact.phone || counterpartRawContact.whatsapp) && (
                              <TouchableOpacity onPress={() => openCall(counterpartRawContact.phone || counterpartRawContact.whatsapp)} style={[styles.contactQuickBtn, {backgroundColor: colors.success}]}>
                                <Ionicons name="call" size={14} color="#fff" />
                                <Text style={styles.contactQuickBtnText}>Appeler</Text>
                              </TouchableOpacity>
                            )}
                            {(counterpartRawContact.phone || counterpartRawContact.whatsapp) && (
                              <TouchableOpacity onPress={() => openWhatsApp(counterpartRawContact.phone || null, counterpartRawContact.whatsapp || null)} style={[styles.contactQuickBtn, {backgroundColor: colors.success}]}>
                                <Ionicons name="logo-whatsapp" size={14} color="#fff" />
                                <Text style={styles.contactQuickBtnText}>WhatsApp</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        )}
                        <Text style={styles.confirmHint}>
                          {currentExchangeStatus === 'completed'
                            ? "Échange finalisé. Vos coordonnées restent visibles ici."
                            : "L'échange sera finalisé automatiquement lorsque les deux auront confirmé."}
                        </Text>
                        {currentExchangeStatus === 'accepted' && (
                          <Text style={styles.confirmHint}>Après finalisation, vos coordonnées seront visibles l'un à l'autre.</Text>
                        )}
                      </>
                    );
                  })()}
                </View>
              )}
              {currentExchangeStatus === 'completed' && (
                <>
                  {contactRequested && !contactShared && (
                    <TouchableOpacity style={styles.contactButton} onPress={handleShareContact}>
                      <Ionicons name="share-social" size={16} color={colors.success} />
                      <Text style={styles.contactButtonText}>Partager contact</Text>
                    </TouchableOpacity>
                  )}
                  {contactShared && (
                    <View style={styles.contactInfo}>
                      <Ionicons name="shield-checkmark" size={16} color={colors.success} />
                      <Text style={styles.contactSharedText}>Coordonnées partagées</Text>
                    </View>
                  )}
                </>
              )}
            </View>
          )}

          <TouchableOpacity style={styles.reportButton} onPress={handleReport}>
            <Ionicons name="flag" size={16} color={colors.error} />
            <Text style={styles.reportButtonText}>Signaler</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal
        visible={selectFromVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectFromVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Choisir un de vos billets</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {myActiveTickets.map((t) => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.ticketOption, selectedFromId === t.id && styles.ticketOptionSelected]}
                  onPress={() => setSelectedFromId(t.id || null)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ticketOptionTitle}>{t.title}</Text>
                    <Text style={styles.ticketOptionSub}>
                      {t.match?.homeTeam} vs {t.match?.awayTeam}
                    </Text>
                    <Text style={styles.ticketOptionSub}>
                      Section {t.currentSeat?.section} • Rangée {t.currentSeat?.row} • Place {String((t.currentSeat as any)?.number)}
                    </Text>
                  </View>
                  <View style={[styles.radio, selectedFromId === t.id && styles.radioSelected]} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{marginTop: 8}}>
              <Text style={{fontSize:13,color:colors.textSecondary,marginBottom:4}}>Message (optionnel) au propriétaire</Text>
              <TextInput
                value={requestMessage}
                onChangeText={setRequestMessage}
                placeholder="Votre message..."
                placeholderTextColor={colors.textSecondary}
                multiline
                style={{minHeight:60, backgroundColor: colors.background, borderRadius:8, padding:10, color: colors.textPrimary}}
              />
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setSelectFromVisible(false)} style={[styles.secondaryButton,{ borderColor: colors.textSecondary }] }>
                <Text style={[styles.secondaryButtonText, { color: colors.textSecondary }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryButton, { opacity: selectedFromId ? 1 : 0.5 }]}
                disabled={!selectedFromId}
                onPress={() => selectedFromId && confirmCreateExchange(selectedFromId)}
              >
                <Text style={styles.primaryButtonText}>Envoyer la demande</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Publié le {new Date(ticket.createdAt).toLocaleDateString('fr-FR')}
        </Text>
        <Text style={styles.footerText}>
          Expire le {new Date(ticket.expiresAt).toLocaleDateString('fr-FR')}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end'
  },
  modalCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 10 },
  ticketOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: colors.background,
    marginBottom: 8
  },
  ticketOptionSelected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: '#eef6ff' },
  ticketOptionTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  ticketOptionSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.textSecondary,
    backgroundColor: colors.surface,
    marginLeft: 12
  },
  radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 10 },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: colors.textSecondary,
  },
  errorText: {
    marginTop: 10,
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  header: {
    backgroundColor: colors.surface,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryContainer: {
    backgroundColor: colors.surface,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  section: {
    marginTop: 10,
    backgroundColor: colors.surface,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 15,
  },
  infoCard: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 15,
  },
  confirmBanner: {
    marginTop: 8,
    backgroundColor: '#f0f9ff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bae6fd'
  },
  confirmHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  confirmTitle: { fontSize: 14, fontWeight: '700', color: colors.info },
  confirmStep: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  confirmStepDone: { },
  confirmStepText: { fontSize: 12, color: colors.textSecondary },
  confirmStepTextDone: { color: colors.success, fontWeight: '700' },
  confirmHint: { marginTop: 6, fontSize: 11, color: colors.textSecondary },
  contactActions: {
    marginTop: 12,
    width: '100%',
    gap: 8,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eef6ff',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginTop: 6,
  },
  contactButtonText: {
    marginLeft: 8,
    color: colors.primary,
    fontWeight: '600'
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginTop: 6,
  },
  contactSharedText: {
    marginLeft: 8,
    color: colors.success,
    fontWeight: '600'
  },
  contactQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  contactQuickBtnText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  descriptionText: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  actionsSection: {
    padding: 20,
    gap: 10,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  reportButtonText: {
    color: colors.error,
    fontSize: 14,
    marginLeft: 4,
  },
  footer: {
    padding: 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  exchangeStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  exchangeStatusText: { fontSize: 12, color: colors.textSecondary, flex: 1 },
  cancelLink: { color: colors.error, fontSize: 12, fontWeight: '600' },
});

export default TicketDetailsScreenV2;
