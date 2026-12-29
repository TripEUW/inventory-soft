<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const q = ref('');
const rows = ref([]);
const cargando = ref(true);
const error = ref('');
const ctx = ref(null);

const grupos = computed(() => {
  const m = new Map();
  for (const r of rows.value) {
    if (!m.has(r.nombre)) m.set(r.nombre, { nombre: r.nombre, versiones: [], fabricante: r.fabricante, oficial: r.version_oficial });
    m.get(r.nombre).versiones.push(r);
  }
  return [...m.values()].map(g => ({
    ...g,
    oficial: g.oficial || g.versiones.find(v => v.version_oficial)?.version_oficial,
    equipos: g.versiones.reduce((a, b) => a + b.equipos, 0),
    cves: g.versiones.reduce((a, b) => a + b.cves, 0),
  }));
});

async function carga() {
  cargando.value = true; error.value = '';
  try { rows.value = await api('/software?q=' + encodeURIComponent(q.value)); }
  catch (e) { error.value = e.message; }
  finally { cargando.value = false; }
}
onMounted(carga);
watch(q, () => { clearTimeout(window.__ts); window.__ts = setTimeout(carga, 250); });

function abreCtx(ev, nombre, v) {
  ev.preventDefault();
  const x = Math.min(ev.clientX, window.innerWidth - 240);
  const y = Math.min(ev.clientY, window.innerHeight - 60);
  ctx.value = { x, y, nombre, version: v.version, id: v.id };
}
function cierraCtx() { ctx.value = null; }
onMounted(() => {
  window.addEventListener('click', cierraCtx);
  window.addEventListener('scroll', cierraCtx, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierraCtx(); });
});

async function promocionar() {
  const c = ctx.value;
  ctx.value = null;
  if (!c) return;
  if (!confirm(t('promocionar') + ' — ' + t('confirmar'))) return;
  try {
    const r = await api(`/software/${c.id}/promocionar`, { method: 'POST' });
    emit('toast', t('promocionar_ok', { v: r.version, n: r.equipos }));
    carga();
  } catch (e) { emit('toast', e.message); }
}
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('software') }}</h2><div class="sub">{{ grupos.length }} · {{ t('ctx_ayuda') }}</div></div>
    <div class="row toolbar">
      <input v-model="q" :placeholder="t('buscar_software')">
      <button class="btn" @click="carga">{{ t('actualizar') }}</button>
    </div>
  </header>

  <div v-if="error" class="empty err">{{ error }}</div>
  <div v-else-if="cargando && !rows.length" class="empty"><span class="spinner"></span></div>
  <div v-else-if="!grupos.length" class="empty">{{ t('sin_software') }}</div>
  <div v-else class="panel tight">
    <table>
      <thead>
        <tr>
          <th>{{ t('nombre') }}</th><th>{{ t('version') }} · {{ t('equipos_col') }}</th><th>{{ t('fabricante') }}</th>
          <th class="num">{{ t('equipos_col') }}</th><th class="num">{{ t('cves_col') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="g in grupos" :key="g.nombre">
          <td><strong>{{ g.nombre }}</strong></td>
          <td>
            <span
              v-for="v in g.versiones" :key="v.id"
              class="chip ver" :class="{ oficial: v.version === g.oficial }"
              @contextmenu="abreCtx($event, g.nombre, v)"
            >{{ v.version }}<template v-if="v.version === g.oficial"> ★ {{ t('oficial') }}</template> · {{ v.equipos }}</span>
            <div v-if="g.versiones.length > 1" class="small" style="color: var(--warn); margin-top: 4px">⚠ {{ t('conflicto') }}</div>
          </td>
          <td class="muted small">{{ g.fabricante || '—' }}</td>
          <td class="num">{{ g.equipos }}</td>
          <td class="num"><span v-if="g.cves" class="chip bad">{{ g.cves }}</span><span v-else class="muted">0</span></td>
        </tr>
      </tbody>
    </table>
  </div>

  <div v-if="ctx" class="ctx" :style="{ left: ctx.x + 'px', top: ctx.y + 'px' }" @click.stop>
    <button @click="promocionar">★ {{ t('promocionar') }} ({{ ctx.nombre }} {{ ctx.version }})</button>
  </div>
</template>
