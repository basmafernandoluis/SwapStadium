import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NotificationService, AppNotification } from '../services/notificationService';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors } from '../theme';
import { ExchangeService, ExchangeRequest } from '../services/exchangeService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthService } from '../services/authService';

const NotificationsScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [derivedItems, setDerivedItems] = useState<AppNotification[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const lastSeenRef = useRef<number>(0);
  const [lastSeen, setLastSeen] = useState<number>(0);

  useEffect(() => {
    const unsub = NotificationService.subscribeForCurrentUser((list) => setItems(list));
    return () => { try { unsub(); } catch {} };
  }, []);

  // Local last-seen handling to support derived notifications
  useEffect(() => {
    (async () => {
      const u = AuthService.getCurrentUser();
      if (!u) return;
      const key = `notif:lastSeen:${u.uid}`;
      const raw = await AsyncStorage.getItem(key);
      const ts = raw ? parseInt(raw, 10) : 0;
      lastSeenRef.current = ts || 0;
      setLastSeen(lastSeenRef.current);
    })();
  }, []);

  // Derived notifications from exchange streams (fallback if no stored notifications)
  useEffect(() => {
    const unsubIn = ExchangeService.subscribeIncoming((inReqs) => {
      computeDerived(inReqs, null);
    });
    const unsubOut = ExchangeService.subscribeOutgoing((outReqs) => {
      computeDerived(null, outReqs);
    });
    return () => { try { unsubIn(); } catch {} try { unsubOut(); } catch {} };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inCache = useRef<ExchangeRequest[] | null>(null);
  const outCache = useRef<ExchangeRequest[] | null>(null);
  const computeDerived = (incoming: ExchangeRequest[] | null, outgoing: ExchangeRequest[] | null) => {
    if (incoming) inCache.current = incoming;
    if (outgoing) outCache.current = outgoing;
    const inc = inCache.current || [];
    const out = outCache.current || [];
    const list: AppNotification[] = [];
    // Incoming: new pending requests -> notification; cancelled by requester -> notification; accepted (bonus)
    inc.forEach((r) => {
      const st = (r.status || 'pending').toLowerCase();
      if (st === 'pending') {
        list.push({
          id: `derived:${r.id}:pending`,
          userId: r.toUserId,
          title: "Nouvelle demande d'échange",
          body: 'Un utilisateur souhaite échanger avec vous.',
          type: 'exchange_request' as any,
          data: { requestId: r.id, toTicketId: r.toTicketId, fromTicketId: r.fromTicketId },
          read: (r.createdAt?.getTime?.() || 0) <= lastSeenRef.current,
          createdAt: r.createdAt,
        });
      } else if (st === 'cancelled') {
        list.push({
          id: `derived:${r.id}:cancelled`,
          userId: r.toUserId,
          title: "Demande d'échange annulée",
          body: "Le demandeur a annulé sa demande.",
          type: 'exchange_cancelled' as any,
          data: { requestId: r.id },
          read: (r.updatedAt?.getTime?.() || 0) <= lastSeenRef.current,
          createdAt: r.updatedAt,
        });
      } else if (st === 'accepted') {
        list.push({
          id: `derived:${r.id}:accepted`,
          userId: r.toUserId,
          title: "Demande acceptée",
          body: "Vous avez accepté une demande d'échange.",
          type: 'exchange_accepted' as any,
          data: { requestId: r.id },
          read: (r.updatedAt?.getTime?.() || 0) <= lastSeenRef.current,
          createdAt: r.updatedAt,
        });
      }
    });
    // Outgoing: rejected -> notification
    out.forEach((r) => {
      const st = (r.status || 'pending').toLowerCase();
      if (st === 'rejected') {
        list.push({
          id: `derived:${r.id}:rejected`,
          userId: r.fromUserId,
          title: "Votre demande a été rejetée",
          body: "Le propriétaire a décliné votre demande.",
          type: 'exchange_rejected' as any,
          data: { requestId: r.id },
          read: (r.updatedAt?.getTime?.() || 0) <= lastSeenRef.current,
          createdAt: r.updatedAt,
        });
      } else if (st === 'accepted') {
        list.push({
          id: `derived:${r.id}:accepted:out`,
          userId: r.fromUserId,
          title: "Demande acceptée",
          body: "Votre demande a été acceptée.",
          type: 'exchange_accepted' as any,
          data: { requestId: r.id },
          read: (r.updatedAt?.getTime?.() || 0) <= lastSeenRef.current,
          createdAt: r.updatedAt,
        });
      } else if (st === 'cancelled') {
        // If you cancelled yourself, we generally don't notify; but include for completeness
        list.push({
          id: `derived:${r.id}:cancelled:out`,
          userId: r.fromUserId,
          title: "Demande annulée",
          body: "Vous avez annulé votre demande.",
          type: 'exchange_cancelled' as any,
          data: { requestId: r.id },
          read: (r.updatedAt?.getTime?.() || 0) <= lastSeenRef.current,
          createdAt: r.updatedAt,
        });
      }
    });
    list.sort((a, b) => (b.createdAt?.getTime?.() || 0) - (a.createdAt?.getTime?.() || 0));
    setDerivedItems(list);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // No explicit reload API since we rely on RT subscription; just a debounce UX
    setTimeout(() => setRefreshing(false), 400);
  }, []);

  const markAllRead = useCallback(async () => {
    const u = AuthService.getCurrentUser();
    if (!u) return;
    const now = Date.now();
    try { await NotificationService.markAllAsRead(); } catch {}
    try { await AsyncStorage.setItem(`notif:lastSeen:${u.uid}`, String(now)); } catch {}
    lastSeenRef.current = now;
    setLastSeen(now);
    // Update derived state to reflect read flags
    computeDerived(null, null as any);
  }, []);

  const renderItem = ({ item }: { item: AppNotification }) => (
    <TouchableOpacity
      style={[styles.card, !item.read && styles.cardUnread]}
      onPress={async () => {
        // 1) Mark as read first (optimistic), then navigate
        const isDerived = !!item.id && item.id.startsWith('derived:');
        if (isDerived) {
          // Derived item: update local lastSeen so it becomes read
          const u = AuthService.getCurrentUser();
          if (u) {
            const ts = Math.max(lastSeenRef.current || 0, item.createdAt?.getTime?.() || Date.now());
            lastSeenRef.current = ts;
            setLastSeen(ts);
            try { await AsyncStorage.setItem(`notif:lastSeen:${u.uid}`, String(ts)); } catch {}
            // Recompute to refresh read flags
            computeDerived(null, null as any);
          }
        } else if (item.id) {
          // Stored item: optimistic local update for immediate UI feedback
          setItems(prev => prev.map(n => (n.id === item.id ? { ...n, read: true } : n)));
          try { await NotificationService.markAsRead(item.id); } catch {}
          // Also bump local lastSeen to update any derived fallbacks (e.g., home badge)
          const u = AuthService.getCurrentUser();
          if (u) {
            const ts = Math.max(lastSeenRef.current || 0, item.createdAt?.getTime?.() || Date.now());
            lastSeenRef.current = ts;
            setLastSeen(ts);
            try { await AsyncStorage.setItem(`notif:lastSeen:${u.uid}`, String(ts)); } catch {}
          }
        }

        // 2) Navigate to Exchanges screen focusing the related request when available
        const reqId = (item.data && (item.data as any).requestId) ? String((item.data as any).requestId) : null;
        if (reqId) {
          try { navigation.navigate('Main', { screen: 'Exchanges', params: { focusRequestId: reqId } } as any); } catch {}
        } else {
          try { navigation.navigate('Main', { screen: 'Exchanges' } as any); } catch {}
        }
      }}
    >
      <View style={styles.cardIconWrap}>
        <Ionicons
          name={
            item.type === 'exchange_request'
              ? 'swap-horizontal'
              : item.type === 'exchange_accepted'
              ? 'checkmark-circle'
              : item.type === 'exchange_rejected'
              ? 'close-circle'
              : item.type === 'exchange_cancelled'
              ? 'alert-circle'
              : item.type === 'exchange_completed'
              ? 'checkmark-done'
              : 'notifications'
          }
          size={22}
          color={item.read ? colors.textSecondary : colors.primary}
        />
      </View>
      <View style={styles.cardBody}>
        <Text style={[styles.cardTitle, !item.read && styles.bold]}>
          {item.title}
        </Text>
        <Text style={styles.cardText}>{item.body}</Text>
        <Text style={styles.cardDate}>
          {item.createdAt ? new Date(item.createdAt).toLocaleString('fr-FR') : ''}
        </Text>
      </View>
      {!item.read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  const showStored = items.length > 0;
  const dataset = showStored ? items : derivedItems;
  if (!dataset.length) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }} />
          <TouchableOpacity onPress={markAllRead}>
            <Text style={styles.markAll}>Tout marquer comme lu</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="notifications-outline" size={80} color={colors.border} />
          <Text style={styles.emptyTitle}>Aucune notification</Text>
          <Text style={styles.emptySubtitle}>Vos notifications apparaîtront ici</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={markAllRead}>
          <Text style={styles.markAll}>Tout marquer comme lu</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={dataset}
        keyExtractor={(it) => it.id!}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  markAll: {
    color: colors.primary,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardUnread: {
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  cardIconWrap: {
    width: 28,
    alignItems: 'center',
    marginTop: 2,
  },
  cardBody: {
    flex: 1,
    marginLeft: 10,
  },
  cardTitle: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  bold: {
    fontWeight: '700',
  },
  cardText: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  cardDate: {
    marginTop: 6,
    fontSize: 11,
    color: colors.textSecondary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginLeft: 8,
    marginTop: 6,
  },
});

export default NotificationsScreen;
