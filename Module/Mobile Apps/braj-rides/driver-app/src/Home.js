import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Alert, Linking, Vibration } from 'react-native';
import * as Location from 'expo-location';
import { api, connectSocket } from './api';
import { useT, rupees } from './i18n';
import QuickChat from './QuickChat';
import { C } from './theme';

const navTo = (lat, lng) => Linking.openURL(`google.navigation:q=${lat},${lng}`).catch(() => Linking.openURL(`https://maps.google.com/?daddr=${lat},${lng}`));

export default function Home() {
  const t = useT();
  const [online, setOnline] = useState(false);
  const [offer, setOffer] = useState(null);
  const [left, setLeft] = useState(0);
  const [ride, setRide] = useState(null);
  const [otp, setOtp] = useState('');
  const [chatTick, setChatTick] = useState(0);
  const [done, setDone] = useState(null); // trip summary after completion
  const watch = useRef(null);
  const sock = useRef(null);
  const lastPos = useRef(null);

  const loadActive = () => api('/driver/rides/active').then((r) => { setRide(r); if (r) setOnline(true); }).catch(() => {});

  useEffect(() => {
    loadActive();
    connectSocket().then((s) => {
      sock.current = s;
      s.on('ride:offer', (o) => { setOffer(o); setLeft(o.timeout_sec); Vibration.vibrate([0, 500, 300, 500]); });
      s.on('ride:offer_expired', () => setOffer(null));
      s.on('ride:update', loadActive);
      s.on('chat:msg', () => setChatTick((x) => x + 1));
    });
    return () => { sock.current?.close(); watch.current?.remove(); };
  }, []);

  // Offer countdown
  useEffect(() => {
    if (!offer) return;
    const id = setInterval(() => setLeft((x) => (x <= 1 ? (setOffer(null), 0) : x - 1)), 1000);
    return () => clearInterval(id);
  }, [offer]);

  // Stream location while online. Foreground only; see README for background tracking.
  useEffect(() => {
    if (!online) { watch.current?.remove(); watch.current = null; return; }
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert('', t('needLoc')); setOnline(false); return; }
      watch.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 }, (p) => {
        lastPos.current = p.coords;
        api('/driver/location', { method: 'POST', body: { lat: p.coords.latitude, lng: p.coords.longitude } }).catch(() => {});
      });
    })();
  }, [online]);

  const toggle = async () => {
    try {
      if (!online) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return Alert.alert('', t('needLoc'));
        const p = await Location.getCurrentPositionAsync({});
        await api('/driver/online', { method: 'POST', body: { online: true, lat: p.coords.latitude, lng: p.coords.longitude } });
        setOnline(true);
      } else { await api('/driver/online', { method: 'POST', body: { online: false } }); setOnline(false); }
    } catch (e) { Alert.alert('', e.message); }
  };

  const accept = async () => {
    try { await api(`/driver/offers/${offer.id}/accept`, { method: 'POST' }); setOffer(null); await loadActive(); }
    catch (e) { setOffer(null); Alert.alert('', e.message); }
  };
  const decline = async () => { const id = offer.id; setOffer(null); api(`/driver/offers/${id}/decline`, { method: 'POST' }).catch(() => {}); };

  const step = async (path, body) => { try { return await api(`/driver/rides/${ride.id}/${path}`, { method: 'POST', body }); } catch (e) { Alert.alert('', e.message); } };

  if (done) return (
    <View style={s.center}>
      <Text style={s.big}>{t('done')}</Text>
      <Text style={s.fare}>{rupees(done.fare_paise)}</Text>
      <Text style={s.hint}>{done.collect_cash ? t('collect') : t('paidUpi')}</Text>
      <TouchableOpacity style={s.btn} onPress={() => { setDone(null); setRide(null); }}><Text style={s.btnTxt}>{t('ok')}</Text></TouchableOpacity>
    </View>
  );

  if (ride) return (
    <View style={s.pad}>
      <Text style={s.big}>{ride.rider_name || t('rider')}</Text>
      <Text style={s.hint}>{t('pickup')}: {ride.pickup_name}</Text>
      <Text style={s.hint}>{t('drop')}: {ride.drop_name}</Text>
      <Text style={s.fare}>{rupees(ride.fare_paise)} · {ride.pay_method === 'upi' ? 'UPI' : t('collect')}</Text>
      {ride.rider_phone ? <TouchableOpacity onPress={() => Linking.openURL(`tel:${ride.rider_phone}`)}><Text style={s.link}>📞 {ride.rider_phone}</Text></TouchableOpacity> : null}

      <QuickChat role="driver" rideId={ride.id} codes={['onway', 'atgate', 'twomin', 'cantfind', 'call', 'traffic']} tick={chatTick} />
      {ride.status !== 'started' && <TouchableOpacity style={s.btn2} onPress={() => navTo(ride.pickup_lat, ride.pickup_lng)}><Text style={s.btn2Txt}>{t('navigate')} ({t('pickup')})</Text></TouchableOpacity>}
      {ride.status === 'started' && <TouchableOpacity style={s.btn2} onPress={() => navTo(ride.drop_lat, ride.drop_lng)}><Text style={s.btn2Txt}>{t('navigate')} ({t('drop')})</Text></TouchableOpacity>}

      {ride.status === 'accepted' && <TouchableOpacity style={s.btn} onPress={async () => { await step('arrived'); loadActive(); }}><Text style={s.btnTxt}>{t('arrived')}</Text></TouchableOpacity>}
      {(ride.status === 'accepted' || ride.status === 'arrived') && <>
        <Text style={s.label}>{t('enterCode')}</Text>
        <TextInput style={s.otp} keyboardType="number-pad" maxLength={4} value={otp} onChangeText={setOtp} />
        <TouchableOpacity style={s.btn} onPress={async () => { if (await step('start', { otp })) { setOtp(''); loadActive(); } }}><Text style={s.btnTxt}>{t('start')}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => Alert.alert('', t('cancelRide') + '?', [{ text: t('no') }, { text: t('yes'), style: 'destructive', onPress: async () => { await step('cancel'); setRide(null); } }])}>
          <Text style={s.cancel}>{t('cancelRide')}</Text></TouchableOpacity>
      </>}
      {ride.status === 'started' && <TouchableOpacity style={[s.btn, { backgroundColor: C.ok }]} onPress={async () => { const r = await step('complete'); if (r) setDone(r); }}><Text style={[s.btnTxt, { color: '#fff' }]}>{t('complete')}</Text></TouchableOpacity>}
    </View>
  );

  return (
    <View style={s.center}>
      <Text style={[s.status, { color: online ? C.ok : C.muted }]}>{online ? t('online') : t('offline')}</Text>
      {online && <Text style={s.hint}>{t('waiting')}</Text>}
      <TouchableOpacity style={[s.toggle, { backgroundColor: online ? C.bad : C.ok }]} onPress={toggle}><Text style={s.toggleTxt}>{online ? t('goOffline') : t('goOnline')}</Text></TouchableOpacity>

      {offer && (
        <View style={s.offer}>
          <Text style={s.offerH}>{t('newRide')} · {left}{t('sec')}</Text>
          <Text style={s.offerFare}>{rupees(offer.fare_paise)}</Text>
          <Text style={s.hint}>{offer.pickup.name} → {offer.drop.name}</Text>
          <Text style={s.hint}>{t('pickup')}: {(offer.pickup_dist_m / 1000).toFixed(1)} km {t('away')} · {(offer.distance_m / 1000).toFixed(1)} km · {offer.pay_method === 'upi' ? 'UPI' : t('cashL')}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity style={[s.btn, { flex: 1, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line }]} onPress={decline}><Text style={s.btnTxt}>{t('decline')}</Text></TouchableOpacity>
            <TouchableOpacity style={[s.btn, { flex: 2, backgroundColor: C.ok }]} onPress={accept}><Text style={[s.btnTxt, { color: '#fff' }]}>{t('accept')}</Text></TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }, pad: { flex: 1, padding: 20 },
  status: { fontSize: 30, fontWeight: '800', marginBottom: 6 }, big: { fontSize: 26, fontWeight: '800', color: C.ink }, fare: { fontSize: 28, fontWeight: '800', color: C.ink, marginVertical: 8 },
  hint: { color: C.muted, fontSize: 16, marginTop: 4 }, link: { color: C.yamuna, fontSize: 18, marginVertical: 8 }, label: { color: C.muted, marginTop: 14 },
  toggle: { marginTop: 24, width: 200, height: 200, borderRadius: 100, alignItems: 'center', justifyContent: 'center', elevation: 6 }, toggleTxt: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center', paddingHorizontal: 12 },
  btn: { backgroundColor: C.gold, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 12 }, btnTxt: { color: C.goldInk, fontSize: 18, fontWeight: '800' },
  btn2: { backgroundColor: '#DDEEF3', padding: 13, borderRadius: 10, alignItems: 'center', marginTop: 12 }, btn2Txt: { color: C.ink, fontWeight: '700', fontSize: 16 },
  otp: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 10, fontSize: 30, letterSpacing: 10, textAlign: 'center' },
  cancel: { color: C.bad, textAlign: 'center', marginTop: 16, fontSize: 16 },
  offer: { position: 'absolute', left: 12, right: 12, bottom: 16, backgroundColor: C.paper, borderRadius: 14, padding: 16, elevation: 14, borderWidth: 2, borderColor: C.gold },
  offerH: { color: C.muted, fontWeight: '700' }, offerFare: { fontSize: 36, fontWeight: '800', color: C.ink },
});
