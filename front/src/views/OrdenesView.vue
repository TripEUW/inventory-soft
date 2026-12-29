<script setup>
import { onMounted, ref } from 'vue';
import { api, fmt } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const rows = ref([]);
const cargando = ref(true);
const error = ref('');

async function carga() {
  cargando.value = true; error.value = '';
  try { rows.value = await api('/ordenes'); } catch (e) { error.value = e.message; }
  finally { cargando.value = false; }
}
onMounted(carga);
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('ordenes') }}</h2></div>
    <button class="btn" @click="carga">{{ t('actualizar') }}</button>
  </header>

  <div v-if="error" class="empty err">{{ error }}</div>
  <div v-else-if="cargando && !rows.length" class="empty"><span class="spinner"></span></div>
  <div v-else-if="!rows.length" class="empty">{{ t('sin_ordenes') }}</div>
  <div v-else class="panel tight">
    <table>
      <thead><tr><th>{{ t('estado') }}</th><th>{{ t('equipos') }}</th><th>{{ t('accion_col') }}</th><th>{{ t('software') }}</th><th>{{ t('motivo') }}</th><th>{{ t('fecha') }}</th></tr></thead>
      <tbody>
        <tr v-for="o in rows" :key="o.id">
          <td><span class="chip" :class="o.estado === 'ejecutada' ? 'ok' : o.estado === 'fallida' ? 'bad' : 'warn'">{{ o.estado }}</span></td>
          <td>{{ o.maquina }}</td><td>{{ o.tipo }}</td>
          <td>{{ o.software }} <span class="muted small">{{ o.version || '' }}</span></td>
          <td class="muted small">{{ o.motivo }}</td>
          <td class="small muted">{{ fmt(o.creada) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
