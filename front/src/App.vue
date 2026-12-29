<script setup>
import { onMounted, ref, watch } from 'vue';
import { t, idioma, cambiaIdioma } from './i18n.js';
import { sesion, api, login, logout, recuperaSesion } from './api.js';
import LoginView from './views/LoginView.vue';
import ResumenView from './views/ResumenView.vue';
import EquiposView from './views/EquiposView.vue';
import SoftwareView from './views/SoftwareView.vue';
import GruposView from './views/GruposView.vue';
import ReglasView from './views/ReglasView.vue';
import CvesView from './views/CvesView.vue';
import OrdenesView from './views/OrdenesView.vue';
import UsuariosView from './views/UsuariosView.vue';
import ConfigView from './views/ConfigView.vue';

const vista = ref('resumen');
const listo = ref(false);
const toasts = ref([]);

const MENU = [
  { id: 'resumen', ic: '▦', key: 'resumen' },
  { id: 'equipos', ic: '▤', key: 'equipos' },
  { id: 'software', ic: '◫', key: 'software' },
  { id: 'grupos', ic: '◧', key: 'grupos' },
  { id: 'reglas', ic: '⛔', key: 'reglas' },
  { id: 'cves', ic: '⚠', key: 'cves' },
  { id: 'ordenes', ic: '⟳', key: 'ordenes' },
  { id: 'usuarios', ic: '👤', key: 'usuarios' },
  { id: 'config', ic: '⚙', key: 'config' },
];

const VISTAS = { resumen: ResumenView, equipos: EquiposView, software: SoftwareView, grupos: GruposView, reglas: ReglasView, cves: CvesView, ordenes: OrdenesView, usuarios: UsuariosView, config: ConfigView };

function toast(msg, bad = false) {
  const id = Date.now() + Math.random();
  toasts.value.push({ id, msg, bad });
  setTimeout(() => { toasts.value = toasts.value.filter(x => x.id !== id); }, 3200);
}
window.__toast = toast;

async function alLogin(u, p) {
  await login(u, p);
  const c = await api('/config');
  if (c.idioma) cambiaIdioma(c.idioma);
  vista.value = 'resumen';
}

async function alSalir() {
  await logout();
}

watch(idioma, () => { document.title = t('app'); }, { deep: true });

onMounted(async () => {
  document.title = t('app');
  if (await recuperaSesion()) {
    try { const c = await api('/config'); if (c.idioma) cambiaIdioma(c.idioma); } catch {}
  }
  listo.value = true;
});
</script>

<template>
  <LoginView v-if="listo && !sesion.token" @login="alLogin" @error="(m) => toast(m, true)" />
  <div v-else-if="listo" class="app">
    <aside class="nav">
      <div class="marca">
        <div class="logo">◫</div>
        <div>{{ t('app') }}<small>{{ t('subtitulo') }}</small></div>
      </div>
      <button v-for="m in MENU" :key="m.id" class="item" :class="{ active: vista === m.id }" @click="vista = m.id">
        <span class="ic">{{ m.ic }}</span>{{ t(m.key) }}
      </button>
      <div class="pie">
        <div class="usuario"><strong>{{ sesion.nombre || sesion.usuario }}</strong>{{ sesion.usuario }} · {{ t(sesion.rol === 'lectura' ? 'lectura' : 'admin') }}</div>
        <button class="btn ghost" style="width:100%" @click="alSalir">{{ t('salir') }}</button>
      </div>
    </aside>
    <main class="main">
      <component :is="VISTAS[vista]" @toast="toast" @navega="(v) => (vista = v)" />
    </main>
  </div>
  <div v-else class="login"><span class="spinner"></span></div>

  <div v-for="x in toasts" :key="x.id" class="toast" :class="{ bad: x.bad }">{{ x.msg }}</div>
</template>
