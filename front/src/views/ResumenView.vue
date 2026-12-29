<script setup>
import { onMounted, ref } from 'vue';
import { api, fmt } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast', 'navega']);
const d = ref(null);
const cargando = ref(true);
const error = ref('');

async function carga() {
  cargando.value = true; error.value = '';
  try { d.value = await api('/resumen'); } catch (e) { error.value = e.message; }
  finally { cargando.value = false; }
}
onMounted(carga);
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('resumen') }}</h2><div class="sub">{{ t('general') }}</div></div>
    <button class="btn" @click="carga">{{ t('actualizar') }}</button>
  </header>

  <div v-if="error" class="empty err">{{ error }}</div>
  <div v-else-if="!d" class="empty"><span class="spinner"></span></div>
  <template v-else>
    <div class="cards">
      <div class="card accent"><div class="lbl">▤ {{ t('equipos_n') }}</div><div class="num">{{ d.equipos }}</div></div>
      <div class="card"><div class="lbl">◫ {{ t('sw_distinto') }}</div><div class="num">{{ d.software }}</div></div>
      <div class="card"><div class="lbl">◧ {{ t('grupos') }}</div><div class="num">{{ d.grupos }}</div></div>
      <div class="card"><div class="lbl">⛔ {{ t('reglas_activas') }}</div><div class="num">{{ d.reglas }}</div></div>
      <div class="card" :class="{ warn: d.ordenes_pendientes > 0 }"><div class="lbl">⟳ {{ t('ord_pend') }}</div><div class="num">{{ d.ordenes_pendientes }}</div></div>
      <div class="card" :class="{ bad: d.cves > 0 }"><div class="lbl">⚠ {{ t('cves_conocidos') }}</div><div class="num">{{ d.cves }}</div></div>
      <div class="card"><div class="lbl">👤 {{ t('usuarios_n') }}</div><div class="num">{{ d.usuarios }}</div></div>
    </div>

    <div class="panel tight">
      <h3 style="padding: 16px 20px 0">{{ t('actividad') }}</h3>
      <div v-if="!d.eventos.length" class="empty" style="margin: 12px 20px 20px">{{ t('sin_actividad') }}</div>
      <table v-else style="margin-top: 12px">
        <tbody>
          <tr v-for="e in d.eventos" :key="e.id">
            <td class="muted small" style="white-space: nowrap; width: 1%">{{ fmt(e.fecha) }}</td>
            <td style="width: 1%"><span class="chip">{{ e.tipo || '' }}</span></td>
            <td>{{ e.texto }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>
