<script setup>
import { computed, onMounted, ref } from 'vue';
import { api } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const rows = ref([]);
const sw = ref([]);
const cargando = ref(true);
const tipo = ref('bloqueo');
const software = ref('');
const version = ref('');
const accion = ref('desinstalar');
const nombres = computed(() => [...new Set(sw.value.map(s => s.nombre))]);

async function carga() {
  cargando.value = true;
  try { [rows.value, sw.value] = await Promise.all([api('/reglas'), api('/software')]); }
  catch (e) { emit('toast', e.message); }
  finally { cargando.value = false; }
}
onMounted(carga);

async function crear() {
  if (!software.value.trim()) return emit('toast', t('nombre'), true);
  if (tipo.value === 'version_valida' && !version.value.trim()) return emit('toast', t('version'), true);
  try {
    await api('/reglas', { method: 'POST', body: { tipo: tipo.value, software: software.value.trim(), version: version.value.trim() || null, accion: accion.value } });
    emit('toast', t('guardado')); software.value = ''; version.value = ''; carga();
  } catch (e) { emit('toast', e.message, true); }
}
async function toggle(r) {
  try { await api('/reglas/' + r.id, { method: 'PATCH', body: { activa: r.activa ? 1 : 0 } }); }
  catch (e) { emit('toast', e.message); carga(); }
}
async function borrar(r) {
  if (!confirm(t('confirmar'))) return;
  try { await api('/reglas/' + r.id, { method: 'DELETE' }); carga(); } catch (e) { emit('toast', e.message); }
}
</script>

<template>
  <header class="cab"><div><h2>{{ t('reglas') }}</h2><div class="sub">{{ t('nueva_regla') }}</div></div></header>

  <div class="panel">
    <h3>{{ t('nueva_regla') }}</h3>
    <div class="grid2">
      <div class="campo"><label>{{ t('tipo') }}</label>
        <select v-model="tipo">
          <option value="bloqueo">{{ t('bloqueo') }}</option>
          <option value="version_valida">{{ t('version_valida') }}</option>
        </select>
      </div>
      <div class="campo"><label>{{ t('software') }}</label>
        <input v-model="software" list="swlist" :placeholder="t('nombre')">
        <datalist id="swlist"><option v-for="n in nombres" :key="n" :value="n" /></datalist>
      </div>
      <div class="campo"><label>{{ t('version') }}</label><input v-model="version" placeholder="24.2.0" :disabled="tipo !== 'version_valida'"></div>
      <div class="campo"><label>{{ t('accion') }}</label>
        <select v-model="accion">
          <option value="desinstalar">{{ t('desinstalar') }}</option>
          <option value="actualizar">{{ t('actualizar_btn') }}</option>
        </select>
      </div>
    </div>
    <button class="btn primary" style="margin-top: 16px" @click="crear">{{ t('guardar') }}</button>
  </div>

  <div v-if="cargando && !rows.length" class="empty"><span class="spinner"></span></div>
  <div v-else-if="!rows.length" class="empty">{{ t('sin_reglas') }}</div>
  <div v-else class="panel tight">
    <table>
      <thead><tr><th>{{ t('tipo') }}</th><th>{{ t('software') }}</th><th>{{ t('version') }}</th><th>{{ t('accion') }}</th><th>{{ t('activa') }}</th><th></th></tr></thead>
      <tbody>
        <tr v-for="r in rows" :key="r.id">
          <td><span class="chip" :class="r.tipo === 'bloqueo' ? 'bad' : 'accent'">{{ r.tipo === 'bloqueo' ? t('bloqueo').split(' ')[0] : t('version_valida').split(' ')[0] }}</span></td>
          <td>{{ r.software }}</td><td>{{ r.version || '—' }}</td><td>{{ r.accion }}</td>
          <td><input v-model="r.activa" type="checkbox" :true-value="1" :false-value="0" @change="toggle(r)"></td>
          <td style="text-align: right"><button class="btn danger sm" @click="borrar(r)">{{ t('eliminar') }}</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
