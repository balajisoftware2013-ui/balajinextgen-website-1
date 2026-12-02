import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { api } from './api';
import { useT, useLang, rupees } from './i18n';
import { C, PLACES } from './theme';
import { MATHURA } from './config';

const VEHICLES = ['bike', 'erickshaw', 'auto', 'cab'];
// Stored on the ride and read by the driver, so keep it bilingual rather than in the rider's language
const PICKUP_NAME = 'My location / मेरी लोकेशन';

export default function Home({ onBooked }) {
  const t = useT();
  const { lang } = useLang();
  const map = useRef(null);
  const [me, setMe] = useState(null);       // { lat, lng }
  const [drop, setDrop] = useState(null);   // { lat, lng, name }
  const [pkg, setPkg] = useState(null);
  const [catalog, setCatalog] = useState({ packages: [], services: [] });
  const [quotes, setQuotes] = useState(null);
  const [vehicle, setVehicle] = useState('erickshaw');
  const [pay, setPay] = useState('cash');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const p = await Location.getCurrentPositionAsync({});
        const c = { lat: p.coords.latitude, lng: p.coords.longitude };
        setMe(c); map.current?.animateToRegion({ latitude: c.lat, longitude: c.lng, latitudeDelta: 0.05, longitudeDelta: 0.05 });
      } else {
        setMe({ lat: MATHURA.latitude, lng: MATHURA.longitude });
      }
    })();
    api('/rider/catalog').then(setCatalog).catch(() => {});
  }, []);

  // Refresh fares whenever pickup, drop or package changes
  useEffect(() => {
    if (!me || (!drop && !pkg)) { setQuotes(null); return; }
    const target = pkg ? { lat: me.lat, lng: me.lng } : drop;
    api('/rider/quote', { method: 'POST', body: { pickup: { lat: me.lat, lng: me.lng, name: PICKUP_NAME }, drop: target, packageId: pkg?.id } })
      .then((q) => { setQuotes(q); if (!q[vehicle]) setVehicle(Object.keys(q)[0]); }).catch((e) => Alert.alert('', e.message));
  }, [me, drop, pkg]);

  const choosePlace = (p) => { setPkg(null); setDrop({ lat: p.lat, lng: p.lng, name: p.name }); map.current?.fitToCoordinates([{ latitude: me.lat, longitude: me.lng }, { latitude: p.lat, longitude: p.lng }], { edgePadding: { top: 60, bottom: 320, left: 40, right: 40 } }); };
  const choosePkg = (p) => { setDrop(null); setPkg(p); setVehicle(p.vehicle_type); };

  const book = async () => {
    setBusy(true);
    try {
      const body = { pickup: { lat: me.lat, lng: me.lng, name: PICKUP_NAME }, drop: pkg ? { lat: me.lat, lng: me.lng, name: pkg.name } : drop,
        vehicleType: vehicle, payMethod: pay, packageId: pkg?.id };
      const r = await api('/rider/rides', { method: 'POST', body });
      onBooked(r.id);
    } catch (e) { if (e.status === 409 && e.data?.rideId) onBooked(e.data.rideId); else Alert.alert('', e.message); }
    setBusy(false);
  };

  const q = quotes?.[vehicle];
  return (
    <View style={{ flex: 1 }}>
      <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={MATHURA} showsUserLocation>
        {drop && <Marker coordinate={{ latitude: drop.lat, longitude: drop.lng }} title={drop.name} />}
      </MapView>

      <View style={s.sheet}>
        {!quotes ? (
          <ScrollView>
            <Text style={s.h}>{t('whereTo')}</Text>
            <Text style={s.sub}>{t('popular')}</Text>
            {PLACES.map((p) => (
              <TouchableOpacity key={p.name} style={s.place} onPress={() => choosePlace(p)}>
                <Text style={s.placeTxt}>{lang === 'hi' ? p.hi : p.name}</Text>
              </TouchableOpacity>
            ))}
            {catalog.packages.length > 0 && <>
              <Text style={[s.sub, { marginTop: 14 }]}>{t('packages')}</Text>
              {catalog.packages.map((p) => (
                <TouchableOpacity key={p.id} style={s.place} onPress={() => choosePkg(p)}>
                  <Text style={s.placeTxt}>{lang === 'hi' && p.name_hi ? p.name_hi : p.name}</Text>
                  <Text style={s.price}>{rupees(p.fare_paise)}</Text>
                </TouchableOpacity>
              ))}
            </>}
            {catalog.services.length > 0 && <>
              <Text style={[s.sub, { marginTop: 14 }]}>{t('services')}</Text>
              {catalog.services.map((x) => <Text key={x.id} style={s.svc}>{lang === 'hi' && x.name_hi ? x.name_hi : x.name}</Text>)}
            </>}
          </ScrollView>
        ) : (
          <View>
            <TouchableOpacity onPress={() => { setDrop(null); setPkg(null); }}><Text style={s.back}>‹ {t('back')}</Text></TouchableOpacity>
            <Text style={s.dest} numberOfLines={1}>{pkg ? pkg.name : drop?.name}</Text>
            {VEHICLES.filter((v) => quotes[v]).map((v) => {
              const x = quotes[v];
              return (
                <TouchableOpacity key={v} onPress={() => setVehicle(v)} style={[s.veh, vehicle === v && s.vehOn]} disabled={!!pkg && v !== pkg.vehicle_type}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vehName}>{t(v)} {x.fare_kind === 'fixed' || x.fare_kind === 'package' ? <Text style={s.tag}> {t('fixed')} </Text> : null}</Text>
                    <Text style={s.vehSub}>{x.drivers_nearby > 0 ? `${x.drivers_nearby} ${t('nearby')} · ${Math.max(1, Math.round(x.closest_m / 250))} ${t('min')}` : t('none')} · {x.est_min} {t('min')}</Text>
                  </View>
                  <Text style={s.fare}>{rupees(x.fare_paise)}</Text>
                </TouchableOpacity>
              );
            })}
            <View style={s.payRow}>
              {['cash', 'upi'].map((m) => (
                <TouchableOpacity key={m} onPress={() => setPay(m)} style={[s.payBtn, pay === m && s.payOn]}><Text style={{ color: C.ink, fontWeight: pay === m ? '700' : '400' }}>{t(m)}</Text></TouchableOpacity>
              ))}
            </View>
            {q && q.drivers_nearby === 0 ? <Text style={s.noDrv}>{t('noDriver')}</Text> : null}
            <TouchableOpacity style={[s.book, (busy || !q || q.drivers_nearby === 0) && { opacity: 0.55 }]} disabled={busy || !q || q.drivers_nearby === 0} onPress={book}>
              {busy ? <ActivityIndicator color={C.goldInk} /> : <Text style={s.bookTxt}>{t('book')} · {q ? rupees(q.fare_paise) : ''}</Text>}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '62%', backgroundColor: C.paper, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, elevation: 12 },
  h: { fontSize: 22, fontWeight: '800', color: C.ink },
  sub: { color: C.muted, marginTop: 6, marginBottom: 4 },
  place: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
  placeTxt: { fontSize: 16, color: C.ink, flexShrink: 1 },
  price: { fontWeight: '700', color: C.ink },
  svc: { paddingVertical: 6, color: C.ink, fontSize: 15 },
  back: { color: C.yamuna, fontSize: 16, marginBottom: 2 },
  dest: { fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 8 },
  veh: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, marginBottom: 8 },
  vehOn: { borderColor: C.gold, backgroundColor: '#FBEFD0' },
  vehName: { fontSize: 17, fontWeight: '700', color: C.ink },
  vehSub: { color: C.muted, fontSize: 13 },
  tag: { backgroundColor: C.ok, color: '#fff', fontSize: 12, fontWeight: '600' },
  fare: { fontSize: 20, fontWeight: '800', color: C.ink },
  noDrv: { color: C.bad, textAlign: 'center', marginTop: 4 },
  payRow: { flexDirection: 'row', gap: 8, marginVertical: 6 },
  payBtn: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: C.line, alignItems: 'center' },
  payOn: { borderColor: C.yamuna, backgroundColor: '#DDEEF3' },
  book: { backgroundColor: C.gold, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  bookTxt: { color: C.goldInk, fontSize: 18, fontWeight: '800' },
});
