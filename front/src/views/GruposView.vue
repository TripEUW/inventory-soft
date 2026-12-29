<script setup>
import { onMounted, ref } from 'vue';
import { api } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const d = ref({ grupos: [], base: [] });
const sw = ref([]);
const cargando = ref(true);
const baseSel = ref('');
const nuevoGrupo = ref('');
const selGrupo = ref({});

async function carga() {
  cargando.value = true;
  try { [d.value, sw.value] = await Promise.all([api('/grupos'), api('/software')]); }
  catch (e) { emit('toast', e.message); }
  finally { cargando.value = false; }
}
onMounted(carga);

async function ejecuta(fn) {
  try { await fn(); await carga(); } catch (e) { emit('toast', e.message); }
}
const addBase = () => baseSel.value && ejecuta(() => api('/base', { method: 'POST', body: { software_id: +baseSel.value } }));
const delBase = (id) => ejecuta(() => api('/base/' + id, { method: 'DELETE' }));
const crearGrupo = () => nuevoGrupo.value.trim() && ejecuta(async () => { await api('/grupos', { method: 'POST', body: { nombre: nuevoGrupo.value.trim() } }); nuevoGrupo.value = ''; });
const borrarGrupo = (g) => confirm(t('confirmar')) && ejecuta(() => api('/grupos/' + g.id, { method: 'DELETE' }));
const addGrupoSw = (g) => selGrupo.value[g.id] && ejecuta(() => api(`/grupos/${g.id}/software`, { method: 'POST', body: { software_id: +selGrupo.value[g.id] } }));
const delGrupoSw = (g, s) => ejecuta(() => api(`/grupos/${g.id}/software/${s.id}`, { method: 'DELETE' }));
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('grupos') }}</h2><div class="sub">{{ t('base_todos') }}</div></div>
  </header>

  <div v-if="cargando && !sw.length" class="empty"><span class="spinner"></span></div>
  <template v-else>
    <div class="panel">
      <h3>{{ t('software_base') }}</h3>
      <div class="row" style="margin-bottom: 12px">
        <select v-model="baseSel" style="flex: 1">
          <option value="">—</option>
          <option v-for="s in sw" :key="s.id" :value="s.id">{{ s.nombre }} {{ s.version }}</option>
        </select>
        <button class="btn primary" @click="addBase">{{ t('anadir_base') }}</button>
      </div>
      <div class="row">
        <span v-for="s in d.base" :key="s.id" class="chip accent">{{ s.nombre }} {{ s.version }} <a href="#" style="color:inherit" @click.prevent="delBase(s.id)">✕</a></span>
        <span v-if="!d.base.length" class="muted">{{ t('sin_asignar') }}</span>
      </div>
    </div>

    <div class="panel">
      <h3>{{ t('nuevo_grupo') }}</h3>
      <div class="row">
        <input v-model="nuevoGrupo" :placeholder="t('grupo') + ' (Administración)'" style="flex: 1" @keyup.enter="crearGrupo">
        <button class="btn primary" @click="crearGrupo">{{ t('crear_grupo') }}</button>
      </div>
    </div>

    <div v-if="!d.grupos.length" class="empty">{{ t('sin_grupos') }}</div>
    <div v-for="g in d.grupos" :key="g.id" class="panel">
      <div class="row" style="justify-content: space-between">
        <h3 style="font-size: 15px">{{ g.nombre }} <span class="muted small" style="font-weight: 400">· {{ g.equipos }} {{ t('equipos_col').toLowerCase() }}</span></h3>
        <button class="btn danger sm" @click="borrarGrupo(g)">{{ t('eliminar') }}</button>
      </div>
      <div v-if="g.descripcion" class="muted small">{{ g.descripcion }}</div>
      <div class="row" style="margin: 12px 0">
        <select v-model="selGrupo[g.id]" style="flex: 1">
          <option value="">—</option>
          <option v-for="s in sw" :key="s.id" :value="s.id">{{ s.nombre }} {{ s.version }}</option>
        </select>
        <button class="btn" @click="addGrupoSw(g)">{{ t('anadir_sw') }}</button>
      </div>
      <div class="row">
        <span v-for="s in g.software" :key="s.id" class="chip">{{ s.nombre }} {{ s.version }} <a href="#" style="color:inherit" @click.prevent="delGrupoSw(g, s)">✕</a></span>
        <span v-if="!g.software.length" class="muted">{{ t('sin_asignar') }}</span>
      </div>
    </div>
  </template>
</template>
