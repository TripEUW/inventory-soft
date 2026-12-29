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
const swFiltro = ref('');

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
    swFiltro.value = '';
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
function cierra() { detalle.value = null; }

// Icono y color según el sistema operativo
function soTipo(so) {
  const s = String(so || '').toLowerCase();
  if (s.includes('server')) return 'srv';
  if (s.includes('windows')) return 'win';
  if (s.includes('linux') || s.includes('ubuntu') || s.includes('debian') || s.includes('centos') || s.includes('fedora')) return 'linux';
  if (s.includes('mac') || s.includes('darwin') || s.includes('os x')) return 'mac';
  return 'other';
}
function soIcono(so) {
  return { win: '🪟', srv: '🗄️', linux: '🐧', mac: '🍎', other: '💻' }[soTipo(so)];
}
const swFiltrado = () => {
  const f = swFiltro.value.trim().toLowerCase();
  const l = detalle.value?.software || [];
  if (!f) return l;
  return l.filter((s) => `${s.nombre} ${s.version} ${s.fabricante || ''}`.toLowerCase().includes(f));
};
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
          <td>
            <div class="eq-cell">
              <span class="so-ico" :class="soTipo(m.so)">{{ soIcono(m.so) }}</span>
              <div><strong>{{ m.nombre }}</strong><div class="muted small">{{ m.fabricante }} {{ m.modelo }}</div></div>
            </div>
          </td>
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

  <div v-if="detalle" class="modal" @click.self="cierra">
    <div class="box ancho eq-det">
      <!-- Cabecera del equipo -->
      <div class="eq-head">
        <div class="eq-avatar" :class="soTipo(detalle.so)">
          <span class="eq-avatar-ico">{{ soIcono(detalle.so) }}</span>
        </div>
        <div class="eq-head-txt">
          <div class="eq-title">
            <h3>{{ detalle.nombre }}</h3>
            <span class="chip" :class="detalle.grupo ? 'accent' : ''">{{ detalle.grupo || t('sin_grupo') }}</span>
            <span class="chip" :class="detalle.ultima_conexion ? 'ok' : 'warn'">● {{ detalle.ultima_conexion ? t('activo') : t('sin_datos') }}</span>
          </div>
          <div class="muted small">
            {{ detalle.so || '—' }} {{ detalle.so_version }} · {{ detalle.arquitectura || '—' }} ·
            {{ detalle.fabricante || '—' }} {{ detalle.modelo || '' }} · {{ detalle.ip || '—' }}
          </div>
        </div>
        <button class="btn ghost eq-close" @click="cierra" :title="t('cerrar')">✕</button>
      </div>

      <div class="mbody">
        <!-- Columna izquierda: datos del equipo -->
        <div class="mcol">
          <h4 class="sec-tit">🖥️ {{ t('equipos') }}</h4>
          <dl class="kv eq-kv">
            <dt>💿 {{ t('sistema') }}</dt><dd>{{ detalle.so || '—' }} <span class="muted">{{ detalle.so_version }}</span></dd>
            <dt>🧩 {{ t('arquitectura') }}</dt><dd>{{ detalle.arquitectura || '—' }}</dd>
            <dt>🏷️ {{ t('fabricante') }}</dt><dd>{{ detalle.fabricante || '—' }} {{ detalle.modelo || '' }}</dd>
            <dt>🔢 {{ t('serie') }}</dt><dd class="mono">{{ detalle.num_serie || '—' }}</dd>
            <dt>⚙️ {{ t('cpu') }}</dt><dd>{{ detalle.cpu || '—' }} <span class="muted">({{ detalle.nucleos || '?' }} núcleos)</span></dd>
            <dt>🧠 {{ t('ram_disco') }}</dt><dd>{{ detalle.ram_gb || '?' }} GB RAM / {{ detalle.disco_gb || '?' }} GB {{ t('disco') }}</dd>
            <dt>🌐 {{ t('ip') }}</dt><dd class="mono">{{ detalle.ip || '—' }} <span class="muted">· {{ detalle.mac || '—' }}</span></dd>
            <dt>👤 {{ t('usuario_col') }}</dt><dd>{{ detalle.usuario || '—' }}</dd>
            <dt>🕒 {{ t('primera_conexion') }}</dt><dd>{{ fmt(detalle.primera_conexion) }}</dd>
            <dt>🕒 {{ t('ultima_conexion') }}</dt><dd>{{ fmt(detalle.ultima_conexion) }}</dd>
          </dl>

          <div class="eq-grupo">
            <label for="g">👥 {{ t('grupo') }}</label>
            <select id="g" v-model="grupoSel" class="sel-ajuste">
              <option value="">{{ t('sin_grupo') }}</option>
              <option v-for="g in grupos" :key="g.id" :value="g.nombre">{{ g.nombre }}</option>
            </select>
            <button class="btn primary sm" @click="guardaGrupo">{{ t('guardar') }}</button>
          </div>
        </div>

        <!-- Columna derecha: software instalado + cola -->
        <div class="mcol">
          <div class="sec-row">
            <h4 class="sec-tit">📦 {{ t('sw_instalado') }} <span class="chip">{{ detalle.software.length }}</span></h4>
            <input v-model="swFiltro" class="sw-buscar" :placeholder="t('buscar_software')">
          </div>
          <div class="tabla-scroll">
            <table class="sw-tabla">
              <thead>
                <tr>
                  <th>{{ t('nombre') }}</th>
                  <th>{{ t('version') }}</th>
                  <th>{{ t('fabricante') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="s in swFiltrado()" :key="s.id">
                  <td>{{ s.nombre }}</td>
                  <td class="muted small">{{ s.version }}</td>
                  <td class="muted small">{{ s.fabricante || '—' }}</td>
                </tr>
                <tr v-if="!detalle.software.length"><td class="muted" colspan="3">{{ t('sin_sw') }}</td></tr>
                <tr v-else-if="!swFiltrado().length"><td class="muted" colspan="3">{{ t('sin_datos') }}</td></tr>
              </tbody>
            </table>
          </div>

          <h4 class="sec-tit" style="margin-top: 18px">⟳ {{ t('ordenes_m') }} <span class="chip">{{ detalle.ordenes.length }}</span></h4>
          <div class="tabla-scroll corta">
            <table>
              <thead>
                <tr><th>{{ t('estado') }}</th><th>{{ t('accion_col') }}</th><th>{{ t('motivo') }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="o in detalle.ordenes" :key="o.id">
                  <td><span class="chip" :class="o.estado === 'ejecutada' ? 'ok' : o.estado === 'fallida' ? 'bad' : 'warn'">{{ o.estado }}</span></td>
                  <td>{{ o.tipo }} {{ o.software }} <span class="muted small">{{ o.version || '' }}</span></td>
                  <td class="muted small">{{ o.motivo }}</td>
                </tr>
                <tr v-if="!detalle.ordenes.length"><td class="muted" colspan="3">{{ t('sin_ordenes') }}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
