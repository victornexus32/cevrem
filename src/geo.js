import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
const native = Capacitor.isNativePlatform();

// Kullanıcıya izin penceresi açmadan, izin daha önce verilmiş mi?
export async function hasLocationPermission() {
  try {
    if (native) { const p = await Geolocation.checkPermissions(); return p.location === 'granted' || p.coarseLocation === 'granted'; }
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted';
  } catch { return false; }
}
export async function getLocation() {
  if (native) {
    const p = await Geolocation.requestPermissions();
    if (p.location !== 'granted' && p.coarseLocation !== 'granted') throw new Error('izin');
    const r = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    return { lat: r.coords.latitude, lng: r.coords.longitude };
  }
  return new Promise((res, rej) => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), rej, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 })
    : rej(new Error('yok')));
}
