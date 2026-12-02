import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { api, connectSocket } from './api';
import { useT, rupees } from './i18n';
import QuickChat from './QuickChat';
import { C } from './theme';

export default function Track({ rideId, onDone }) {
  const t = useT();
  const [ride, setRide] = useState(null);
  const [driverPos, setDriverPos] = useState(null);
  const [stars, setStars] = useState(0);
  const [rated, setRated] = useState(false);
  const [chatTick, setChatTick] = useState(0);
  const sock = useRef(null);

  const load = () => api(`/rider/rides/${rideId}`).then((r) => { setRide(r); if (r.driver_lat) setDriverPos({ latitude: r.driver_lat, longitude: r.driver_lng }); }).catch(() => {});

  useEffect(() => {
    load();
    const poll = setInterval(load, 5000); // fallback if the socket drops
    connectSocket().then((s) => {
      sock.current = s;
      s.on('ride:update', load);
      s.on('chat:msg', () => setChatTick((x) => x + 1));
      s.on('driver:location', (d) => d.rideId === rideId && setDriverPos({ latitude: d.lat, longitude: d.lng }));
    });
    return () => { clearInterval(poll); sock.current?.close(); };
  }, [rideId]);

  if (!ride) return <View style={s.center}><ActivityIndicator color={C.yamuna} size="large" /></View>;

  const statusText = { searching: t('finding'), accepted: t('coming'), arrived: t('arrived'), started: t('started'), completed: t('completed'),
    cancelled: t('cancelled'), no_driver: t('noDriver'), scheduled: '…' }[ride.status];
  const live = ['searching', 'accepted', 'arrived', 'started'].includes(ride.status);
  const driverVisible = ['accepted', 'arrived', 'started'].includes(ride.status);

  const cancel = () => Alert.alert('', t('cancel') + '?', [{ text: t('no') }, { text: t('cancel'), style: 'destructive',
    onPress: async () => { try { await api(`/rider/rides/${rideId}/cancel`, { method: 'POST' }); load(); } catch (e) { Alert.alert('', e.message); } } }]);

  const sos = async () => {
    let loc = {};
    try { const p = await Location.getCurrentPositionAsync({}); loc = { lat: p.coords.latitude, lng: p.coords.longitude }; } catch {}
    await api(`/rider/rides/${rideId}/sos`, { method: 'POST', body: loc }).catch(() => {});
    Alert.alert(t('sos'), t('sosAlert'), [{ text: t('sosCall'), onPress: () => Linking.openURL('tel:112') }, { text: t('ok') }]);
  };

  const share = () => {
    const msg = t('shareMsg').replace('{name}', ride.driver_name).replace('{veh}', ride.vehicle_no).replace('{phone}', ride.driver_phone) +
      (driverPos ? ` ${t('liveSpot')}: https://maps.google.com/?q=${driverPos.latitude},${driverPos.longitude}` : '');
    Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`).catch(() => Alert.alert('', t('noWa')));
  };

  const rate = async (n) => { setStars(n); await api(`/rider/rides/${rideId}/rate`, { method: 'POST', body: { stars: n } }).catch(() => {}); setRated(true); };

  return (
    <View style={{ flex: 1 }}>
      <MapView style={{ flex: 1 }} region={{ latitude: driverVisible && driverPos ? driverPos.latitude : ride.pickup_lat, longitude: driverVisible && driverPos ? driverPos.longitude : ride.pickup_lng, latitudeDelta: 0.04, longitudeDelta: 0.04 }}>
        <Marker coordinate={{ latitude: ride.pickup_lat, longitude: ride.pickup_lng }} pinColor="green" />
        <Marker coordinate={{ latitude: ride.drop_lat, longitude: ride.drop_lng }} />
        {driverVisible && driverPos && <Marker coordinate={driverPos} pinColor="orange" title={ride.driver_name} />}
      </MapView>
      <View style={s.card}>
        <Text style={s.status}>{statusText}</Text>
        {live && ride.status === 'searching' && <ActivityIndicator color={C.yamuna} style={{ marginVertical: 8 }} />}

        {driverVisible && <>
          <Text style={s.driver}>{ride.driver_name} · {ride.vehicle_no} · ★ {Number(ride.rating_avg).toFixed(1)}</Text>
          {ride.status !== 'started' && <View style={s.codeBox}><Text style={s.codeLabel}>{t('tripCode')}</Text><Text style={s.code}>{ride.otp}</Text></View>}
          <View style={s.row}>
            <TouchableOpacity style={s.btn} onPress={() => Linking.openURL(`tel:${ride.driver_phone}`)}><Text style={s.btnTxt}>{t('call')}</Text></TouchableOpacity>
            <TouchableOpacity style={s.btn} onPress={share}><Text style={s.btnTxt}>{t('share')}</Text></TouchableOpacity>
            <TouchableOpacity style={[s.btn, { backgroundColor: C.bad }]} onPress={sos}><Text style={[s.btnTxt, { color: '#fff' }]}>{t('sos')}</Text></TouchableOpacity>
          </View>
          <QuickChat role="rider" rideId={rideId} codes={['here', 'wait', 'where', 'coming', 'call', 'thanks']} tick={chatTick} />
        </>}

        <Text style={s.fare}>{t('pay')}: {rupees(ride.fare_paise)} · {ride.pay_method === 'upi' ? t('upi') : t('cash')}</Text>

        {['searching', 'accepted', 'arrived'].includes(ride.status) && <TouchableOpacity onPress={cancel}><Text style={s.cancel}>{t('cancel')}</Text></TouchableOpacity>}

        {ride.status === 'completed' && (rated ? <Text style={s.status}>{t('thanks')}</Text> : <>
          <Text style={s.sub}>{t('rate')}</Text>
          <View style={s.row}>{[1, 2, 3, 4, 5].map((n) => <TouchableOpacity key={n} onPress={() => rate(n)}><Text style={{ fontSize: 38, color: n <= stars ? C.gold : C.line }}>★</Text></TouchableOpacity>)}</View>
        </>)}

        {!live && <TouchableOpacity style={[s.btn, { marginTop: 10, backgroundColor: C.gold }]} onPress={onDone}><Text style={s.btnTxt}>{ride.status === 'no_driver' ? t('tryAgain') : t('home')}</Text></TouchableOpacity>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.paper, padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16, elevation: 12 },
  status: { fontSize: 21, fontWeight: '800', color: C.ink },
  sub: { color: C.muted, marginTop: 8 },
  driver: { fontSize: 16, color: C.ink, marginTop: 6 },
  codeBox: { backgroundColor: '#FBEFD0', borderRadius: 10, padding: 10, marginVertical: 10, alignItems: 'center' },
  codeLabel: { color: C.muted, fontSize: 13 },
  code: { fontSize: 34, fontWeight: '800', letterSpacing: 8, color: C.goldInk },
  row: { flexDirection: 'row', gap: 8, marginVertical: 6, justifyContent: 'center' },
  btn: { flex: 1, backgroundColor: '#DDEEF3', padding: 11, borderRadius: 8, alignItems: 'center' },
  btnTxt: { fontWeight: '700', color: C.ink },
  fare: { color: C.ink, marginTop: 6, fontSize: 16 },
  cancel: { color: C.bad, textAlign: 'center', marginTop: 12, fontSize: 16 },
});
