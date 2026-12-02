import Constants from 'expo-constants';
// Set extra.apiUrl in app.json. For local testing use your PC's LAN IP, e.g. http://192.168.1.5:4000
export const API_URL = (Constants.expoConfig?.extra?.apiUrl || 'http://10.0.2.2:4000').replace(/\/$/, '');
export const MATHURA = { latitude: 27.4924, longitude: 77.6737, latitudeDelta: 0.12, longitudeDelta: 0.12 };
