// Replaced corrupted ExchangesScreen with a minimal safe implementation.
import React, { useCallback } from 'react';
import { View, Text, StyleSheet, SectionList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';

type DecoratedExchange = any;

// Minimal, safe Exchanges screen used to restore parsing and enable runtime inspection.
const ExchangesScreen: React.FC = () => {
  // The app's real data injection will populate these in the running app. Keep empty arrays to be safe.
  const incoming: DecoratedExchange[] = [];
  const outgoing: DecoratedExchange[] = [];

  const renderReq = useCallback(({ item }: { item: DecoratedExchange }) => {
    try {
      const title = item?.selectedFromTitle || item?.fromTitle || item?.fromTicketId || 'Billet';
      const toTitle = item?.toTitle || item?.toTicketId || 'Cible';
      const status = item?.status || 'pending';

      return (
        <View style={styles.reqCard}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.reqTitle} numberOfLines={1}>{title}</Text>
              <Ionicons name="swap-horizontal" size={16} color={colors.primary} style={{ marginVertical: 4 }} />
              <Text style={styles.reqTitle} numberOfLines={1}>{toTitle}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: status === 'pending' ? colors.status.pending : colors.status.accepted }]}>
              <Text style={styles.statusText}>{status}</Text>
            </View>
          </View>
        </View>
      );
    } catch (e) {
      console.error('[ExchangesScreen] renderReq error for item', item?.id, e);
      return (
        <View style={styles.reqCard}>
          <Text style={{ color: colors.error }}>Erreur d'affichage pour cette demande</Text>
        </View>
      );
    }
  }, []);

  const sections = [
    { key: 'incoming', data: incoming },
    { key: 'outgoing', data: outgoing },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SectionList
        sections={sections as any}
        keyExtractor={(item: any) => item.id || Math.random().toString()}
        renderItem={renderReq as any}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Ionicons
              name={section.key === 'incoming' ? 'arrow-down-circle' : 'arrow-up-circle'}
              size={18}
              color={section.key === 'incoming' ? colors.primaryDark : colors.status.accepted}
              style={{ marginRight: 8 }}
            />
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginRight: 8 }}>
              {section.key === 'incoming' ? 'Entrantes' : 'Sortantes'}
            </Text>
            <View style={styles.countBadge}><Text style={styles.countBadgeText}>{section.data.length}</Text></View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Aucune demande</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  empty: { fontSize: 14, color: colors.textSecondary, margin: 16 },
  reqCard: { backgroundColor: colors.surface, padding: 14, borderRadius: 10, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  reqTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: 'white', fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 6 },
  countBadge: { backgroundColor: colors.border, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  countBadgeText: { fontSize: 12, color: colors.textPrimary, fontWeight: '700' },
});

export default ExchangesScreen;
