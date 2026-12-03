import * as SecureStore from 'expo-secure-store';
import { io } from 'socket.io-client';
import { API_URL } from './config';
import { errText } from './i18n';

let token = null;
export const getToken = async () => token || (token = await SecureStore.getItemAsync('token'));
export const setToken = async (t) => { token = t; t ? await SecureStore.setItemAsync('token', t) : await SecureStore.deleteItemAsync('token'); };

export async function api(path, { method = 'GET', body } = {}) {
  const t = await getToken();
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error(errText('Network request failed')), { status: 0 });
  }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) { await setToken(null); throw Object.assign(new Error('signed_out'), { code: 401 }); }
  if (!res.ok) throw Object.assign(new Error(errText(json.error || 'Request failed')), { status: res.status, data: json });
  return json;
}

export async function connectSocket() {
  const t = await getToken();
  return io(API_URL, { auth: { token: t }, transports: ['websocket'], reconnection: true });
}
