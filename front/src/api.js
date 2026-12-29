// Cliente HTTP y estado de sesión
import { reactive } from 'vue';

export const sesion = reactive({
  token: localStorage.getItem('ocsw_token') || '',
  usuario: null,
  nombre: '',
  rol: '',
});

export async function api(path, opts = {}) {
  const res = await fetch('/api/admin' + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sesion.token, ...(opts.headers || {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  if (res.status === 401) {
    cierraSesionLocal();
    throw new Error('Sesión caducada');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Error ' + res.status);
  return data;
}

export async function login(usuario, password) {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario, password }),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Error');
  sesion.token = d.token;
  sesion.usuario = d.usuario;
  sesion.nombre = d.nombre;
  sesion.rol = d.rol;
  localStorage.setItem('ocsw_token', d.token);
  return d;
}

export async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + sesion.token } });
  } catch {}
  cierraSesionLocal();
}

export function cierraSesionLocal() {
  sesion.token = '';
  sesion.usuario = null;
  localStorage.removeItem('ocsw_token');
}

export async function recuperaSesion() {
  if (!sesion.token) return false;
  const res = await fetch('/api/me', { headers: { Authorization: 'Bearer ' + sesion.token } });
  if (!res.ok) { cierraSesionLocal(); return false; }
  const d = await res.json();
  sesion.usuario = d.usuario; sesion.nombre = d.nombre; sesion.rol = d.rol;
  return true;
}

export const fmt = (d) => (d ? new Date(String(d).replace(' ', 'T')).toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—');
