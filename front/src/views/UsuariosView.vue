<script setup>
import { onMounted, ref } from 'vue';
import { api, fmt } from '../api.js';
import { t } from '../i18n.js';

const emit = defineEmits(['toast']);
const rows = ref([]);
const cargando = ref(true);
const modal = ref(null); // { modo: 'nuevo'|'editar'|'pw', u }
const form = ref({ usuario: '', nombre: '', email: '', rol: 'admin', activo: 1, password: '' });

async function carga() {
  cargando.value = true;
  try { rows.value = await api('/usuarios'); } catch (e) { emit('toast', e.message); }
  finally { cargando.value = false; }
}
onMounted(carga);

function abrir(modo, u = null) {
  modal.value = { modo, u };
  form.value = u
    ? { usuario: u.usuario, nombre: u.nombre || '', email: u.email || '', rol: u.rol, activo: u.activo, password: '' }
    : { usuario: '', nombre: '', email: '', rol: 'admin', activo: 1, password: '' };
}
async function guardar() {
  try {
    if (modal.value.modo === 'nuevo') {
      await api('/usuarios', { method: 'POST', body: form.value });
    } else if (modal.value.modo === 'editar') {
      await api('/usuarios/' + modal.value.u.id, { method: 'PUT', body: { nombre: form.value.nombre, email: form.value.email, rol: form.value.rol, activo: form.value.activo ? 1 : 0 } });
    } else {
      if (!form.value.password) return emit('toast', t('password'), true);
      await api('/usuarios/' + modal.value.u.id, { method: 'PUT', body: { password: form.value.password } });
    }
    modal.value = null; emit('toast', t('guardado')); carga();
  } catch (e) { emit('toast', e.message, true); }
}
async function borrar(u) {
  if (!confirm(t('confirmar'))) return;
  try { await api('/usuarios/' + u.id, { method: 'DELETE' }); carga(); } catch (e) { emit('toast', e.message, true); }
}
</script>

<template>
  <header class="cab">
    <div><h2>{{ t('usuarios_titulo') }}</h2></div>
    <button class="btn primary" @click="abrir('nuevo')">+ {{ t('nuevo_usuario') }}</button>
  </header>

  <div v-if="cargando && !rows.length" class="empty"><span class="spinner"></span></div>
  <div v-else class="panel tight">
    <table>
      <thead><tr><th>{{ t('usuario') }}</th><th>{{ t('nombre') }}</th><th>{{ t('email') }}</th><th>{{ t('rol') }}</th><th>{{ t('origen') }}</th><th>{{ t('ultimo_acceso') }}</th><th></th></tr></thead>
      <tbody>
        <tr v-for="u in rows" :key="u.id">
          <td><strong>{{ u.usuario }}</strong> <span v-if="!u.activo" class="chip bad">{{ t('revocado') }}</span></td>
          <td>{{ u.nombre || '—' }}</td><td>{{ u.email || '—' }}</td>
          <td><span class="chip">{{ u.rol }}</span></td>
          <td><span class="chip">{{ u.origen }}</span></td>
          <td class="small muted">{{ fmt(u.ultimo_acceso) }}</td>
          <td>
            <div class="row" style="justify-content: flex-end">
              <button class="btn sm" @click="abrir('editar', u)">{{ t('editar') }}</button>
              <button class="btn sm" @click="abrir('pw', u)">{{ t('cambiar_pw') }}</button>
              <button class="btn sm danger" @click="borrar(u)">{{ t('eliminar') }}</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <div v-if="modal" class="modal" @click.self="modal = null">
    <div class="box">
      <div class="row" style="justify-content: space-between; margin-bottom: 8px">
        <h3 style="font-size: 16px">{{ modal.modo === 'nuevo' ? t('nuevo_usuario') : modal.modo === 'editar' ? t('editar') : t('cambiar_pw') }}</h3>
        <button class="btn ghost" @click="modal = null">✕</button>
      </div>
      <template v-if="modal.modo !== 'pw'">
        <label>{{ t('usuario') }}</label><input v-model="form.usuario" :disabled="modal.modo === 'editar'">
        <label>{{ t('nombre') }}</label><input v-model="form.nombre">
        <label>{{ t('email') }}</label><input v-model="form.email" type="email">
        <div class="grid2">
          <div class="campo"><label>{{ t('rol') }}</label>
            <select v-model="form.rol"><option value="admin">admin</option><option value="lectura">lectura</option></select>
          </div>
          <div class="campo" v-if="modal.modo === 'editar'"><label>{{ t('activa') }}</label>
            <select v-model="form.activo"><option :value="1">{{ t('si') }}</option><option :value="0">{{ t('no') }}</option></select>
          </div>
        </div>
      </template>
      <template v-if="modal.modo !== 'editar'">
        <label>{{ t('password') }}</label><input v-model="form.password" type="password">
      </template>
      <button class="btn primary" style="margin-top: 16px" @click="guardar">{{ t('guardar') }}</button>
    </div>
  </div>
</template>
