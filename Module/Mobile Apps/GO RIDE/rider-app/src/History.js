import React, { useEffect, useState } from 'react';
import { FlatList, View, Text, StyleSheet } from 'react-native';
import { api } from './api';
import { useT, rupees } from './i18n';
import { C } from './theme';

export default function History() {
  const t = useT();
  const [rows, setRows] = useState([]);
  useEffect(() => { api('/rider/history').then(setRows).catch(() => {}); }, []);
  return (
    <FlatList data={rows} keyExtractor={(r) => String(r.id)} contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={<Text style={s.h}>{t('history')}</Text>}
      renderItem={({ item }) => (
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.to} numberOfLines={1}>{item.drop_name || '—'}</Text>
            <Text style={s.sub}>{new Date(item.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · {t(item.vehicle_type)}</Text>
          </View>
          <Text style={s.fare}>{item.status === 'completed' ? rupees(item.fare_paise) : t(item.status === 'cancelled' ? 'cancelled' : 'noDriver')}</Text>
        </View>
      )} />
  );
}
const s = StyleSheet.create({
  h: { fontSize: 22, fontWeight: '800', color: C.ink, marginBottom: 10 },
  row: { flexDirection: 'row', backgroundColor: C.paper, padding: 12, borderRadius: 10, marginBottom: 8, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  to: { fontSize: 16, fontWeight: '600', color: C.ink }, sub: { color: C.muted, fontSize: 13 }, fare: { fontWeight: '700', color: C.ink },
});
