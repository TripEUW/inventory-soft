<script setup>
import { onMounted, ref, watch } from 'vue';
import { api, fmt } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const q = ref('');
const rows = ref([]);
const cargando = ref(true);
const error = ref('');
const detalle = ref(null);
const grupos = ref([]);
const grupoSel = ref('');

async function carga() {
  cargando.value = true; error.value = '';
  try { rows.value = await api('/maquinas?q=' + encodeURIComponent(q.value)); }
  catch (e) { error.value = e.message; }
  finally { cargando.value = false; }
}
onMounted(carga);
watch(q, () => { clearTimeout(window.__t); window.__t = setTimeout(carga, 250); });

async function ver(id) {
  try {
    detalle.value = await api('/maquinas/' + id);
    grupoSel.value = detalle.value.grupo || '';
    grupos.value = (await api('/grupos')).grupos;
  } catch (e) { emit('toast', e.message); }
}
async function guardaGrupo() {
  try {
    await api('/maquinas/' + detalle.value.id, { method: 'PUT', body: { grupo: grupoSel.value } });
    emit('toast', t('guardado'));
    detalle.value = null; carga();
  } catch (e) { emit('toast', e.message); }
}
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('equipos') }}</h2><div class="sub">{{ rows.length }} {{ t('equipos_n').toLowerCase() }}</div></div>
    <div class="row toolbar">
      <input v-model="q" :placeholder="t('buscar_equipos')">
      <button class="btn" @click="carga">{{ t('actualizar') }}</button>
    </div>
  </header>

  <div v-if="error" class="empty err">{{ error }}</div>
  <div v-else-if="cargando && !rows.length" class="empty"><span class="spinner"></span></div>
  <div v-else-if="!rows.length" class="empty">{{ t('sin_equipos') }}</div>
  <div v-else class="panel tight">
    <table>
      <thead>
        <tr>
          <th>{{ t('equipos') }}</th><th>{{ t('sistema') }}</th><th>{{ t('grupo') }}</th><th>{{ t('ip') }}</th>
          <th>{{ t('usuario_col') }}</th><th class="num">{{ t('software') }}</th><th>{{ t('ultima_conexion') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="m in rows" :key="m.id" class="clic" @click="ver(m.id)" :title="t('ver')">
          <td><strong>{{ m.nombre }}</strong><div class="muted small">{{ m.fabricante }} {{ m.modelo }}</div></td>
          <td>{{ m.so || '—' }}<div class="muted small">{{ m.so_version }}</div></td>
          <td><span v-if="m.grupo" class="chip accent">{{ m.grupo }}</span><span v-else class="muted">—</span></td>
          <td>{{ m.ip || '—' }}</td>
          <td>{{ m.usuario || '—' }}</td>
          <td class="num">{{ m.num_software }}</td>
          <td class="small muted">{{ fmt(m.ultima_conexion) }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div v-if="detalle" class="modal" @click.self="detalle = null">
    <div class="box ancho">
      <div class="row" style="justify-content: space-between; margin-bottom: 16px">
        <h3 style="font-size: 16px">{{ detalle.nombre }}</h3>
        <button class="btn ghost" @click="detalle = null">✕</button>
      </div>
      <div class="mbody">
      <div class="mcol">
      <dl class="kv">
        <dt>{{ t('sistema') }}</dt><dd>{{ detalle.so || '—' }} {{ detalle.so_version }}</dd>
        <dt>{{ t('arquitectura') }}</dt><dd>{{ detalle.arquitectura || '—' }}</dd>
        <dt>{{ t('fabricante') }}</dt><dd>{{ detalle.fabricante || '—' }} {{ detalle.modelo }}</dd>
        <dt>{{ t('serie') }}</dt><dd>{{ detalle.num_serie || '—' }}</dd>
        <dt>{{ t('cpu') }}</dt><dd>{{ detalle.cpu || '—' }} ({{ detalle.nucleos || '?' }})</dd>
        <dt>{{ t('ram_disco') }}</dt><dd>{{ detalle.ram_gb || '?' }} GB / {{ detalle.disco_gb || '?' }} GB</dd>
        <dt>{{ t('ip') }}</dt><dd>{{ detalle.ip || '—' }} · {{ detalle.mac || '—' }}</dd>
        <dt>{{ t('usuario_col') }}</dt><dd>{{ detalle.usuario || '—' }}</dd>
        <dt>{{ t('primera_conexion') }}</dt><dd>{{ fmt(detalle.primera_conexion) }}</dd>
        <dt>{{ t('ultima_conexion') }}</dt><dd>{{ fmt(detalle.ultima_conexion) }}</dd>
      </dl>

      <label for="g">{{ t('grupo') }}</label>
      <div class="row">
        <select id="g" v-model="grupoSel" style="flex: 1">
          <option value="">{{ t('sin_grupo') }}</option>
          <option v-for="g in grupos" :key="g.id" :value="g.nombre">{{ g.nombre }}</option>
        </select>
        <button class="btn primary" @click="guardaGrupo">{{ t('guardar') }}</button>
      </div>
      </div>

      <div class="mcol">
      <h3 style="margin: 0 0 8px">{{ t('sw_instalado') }} ({{ detalle.software.length }})</h3>
      <div style="max-height: 46vh; overflow: auto; border: 1px solid var(--line); border-radius: 8px">
        <table>
          <thead><tr><th>{{ t('nombre') }}</th><th>{{ t('version') }}</th><th>{{ t('fabricante') }}</th></tr></thead>
          <tbody>
            <tr v-for="s in detalle.software" :key="s.id">
              <td>{{ s.nombre }}</td><td class="muted small">{{ s.version }}</td><td class="muted small">{{ s.fabricante }}</td>
            </tr>
            <tr v-if="!detalle.software.length"><td class="muted" colspan="3">{{ t('sin_sw') }}</td></tr>
          </tbody>
        </table>
      </div>

      <h3 style="margin: 20px 0 8px">{{ t('ordenes_m') }} ({{ detalle.ordenes.length }})</h3>
      <div style="max-height: 28vh; overflow: auto; border: 1px solid var(--line); border-radius: 8px">
        <table>
          <tbody>
            <tr v-for="o in detalle.ordenes" :key="o.id">
              <td><span class="chip" :class="o.estado === 'ejecutada' ? 'ok' : o.estado === 'fallida' ? 'bad' : 'warn'">{{ o.estado }}</span></td>
              <td>{{ o.tipo }} {{ o.software }} {{ o.version || '' }}</td>
              <td class="muted small">{{ o.motivo }}</td>
            </tr>
            <tr v-if="!detalle.ordenes.length"><td class="muted">{{ t('sin_ordenes') }}</td></tr>
          </tbody>
        </table>
      </div>
      </div>
      </div>
    </div>
  </div>
</template>
