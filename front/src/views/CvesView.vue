<script setup>
import { onMounted, ref } from 'vue';
import { api } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const rows = ref([]);
const cargando = ref(true);
const sincronizando = ref(false);
const error = ref('');

async function carga() {
  cargando.value = true; error.value = '';
  try { rows.value = await api('/cves'); } catch (e) { error.value = e.message; }
  finally { cargando.value = false; }
}
onMounted(carga);

async function sincronizar() {
  sincronizando.value = true;
  try { const r = await api('/cves/sincronizar', { method: 'POST', body: {} }); emit('toast', `${r.total} CVEs`); await carga(); }
  catch (e) { emit('toast', e.message, true); }
  finally { sincronizando.value = false; }
}
async function mitigar(c, accion) {
  let version = null;
  if (accion === 'actualizar') { version = prompt(t('version_objetivo'), ''); if (version === null) return; }
  try {
    const r = await api(`/cves/${c.id}/mitigar`, { method: 'POST', body: { accion, version } });
    emit('toast', `${r.afectados} ${t('equipos_col').toLowerCase()}`); carga();
  } catch (e) { emit('toast', e.message, true); }
}
const sevClass = (s) => /crít|crit|high|alta/i.test(s || '') ? 'bad' : /med/i.test(s || '') ? 'warn' : 'ok';
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('cves_titulo') }}</h2><div class="sub">Microsoft MSRC · NVD</div></div>
    <button class="btn primary" :disabled="sincronizando" @click="sincronizar">
      <span v-if="sincronizando" class="spinner"></span>{{ sincronizando ? t('sincronizando') : t('sincronizar') }}
    </button>
  </header>

  <div v-if="error" class="empty err">{{ error }}</div>
  <div v-else-if="cargando && !rows.length" class="empty"><span class="spinner"></span></div>
  <div v-else-if="!rows.length" class="empty">{{ t('sin_cves') }}</div>
  <div v-else class="panel tight">
    <table>
      <thead><tr><th>CVE</th><th>{{ t('severidad') }}</th><th>{{ t('afectado') }}</th><th class="num">{{ t('equipos_col') }}</th><th>{{ t('mitigacion') }}</th></tr></thead>
      <tbody>
        <tr v-for="c in rows" :key="c.id">
          <td style="max-width: 420px">
            <a :href="c.url" target="_blank" rel="noopener">{{ c.id }}</a>
            <div class="muted small">{{ (c.descripcion || '').slice(0, 160) }}</div>
          </td>
          <td><span class="chip" :class="sevClass(c.severidad)">{{ c.severidad || '—' }} <template v-if="c.cvss">· {{ c.cvss }}</template></span></td>
          <td>
            <div v-for="s in c.software_afectado" :key="s.nombre + s.version" class="small">{{ s.nombre }} <span class="muted">{{ s.version }}</span></div>
            <span v-if="!c.software_afectado?.length" class="muted">—</span>
          </td>
          <td class="num">{{ c.equipos_afectados }}</td>
          <td>
            <div class="row">
              <button class="btn sm" @click="mitigar(c, 'desinstalar')">{{ t('desinstalar') }}</button>
              <button class="btn sm" @click="mitigar(c, 'actualizar')">{{ t('actualizar_btn') }}</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
