<script setup>
import { onMounted, ref, watch } from 'vue';
import { api } from '../api.js';
import { t, cambiaIdioma } from '../i18n.js';

const emit = defineEmits(['toast']);
const c = ref(null);
const cargando = ref(true);

async function carga() {
  cargando.value = true;
  try { c.value = await api('/config'); } catch (e) { emit('toast', e.message); }
  finally { cargando.value = false; }
}
onMounted(carga);

async function guardar() {
  try {
    const body = { ...c.value, ssl_activo: c.value.ssl_activo === '1' || c.value.ssl_activo === true ? '1' : '0' };
    await api('/config', { method: 'PUT', body });
    cambiaIdioma(body.idioma);
    emit('toast', t('guardado'));
  } catch (e) { emit('toast', e.message, true); }
}
async function copiaToken() {
  try { await navigator.clipboard.writeText(c.value.token_cliente); emit('toast', t('copiado')); } catch { emit('toast', c.value.token_cliente); }
}
</script>

<template>
  <header class="cab"><div><h2>{{ t('config_titulo') }}</h2></div></header>

  <div v-if="cargando && !c" class="empty"><span class="spinner"></span></div>
  <template v-else-if="c">
    <div class="panel">
      <h3>{{ t('general') }}</h3>
      <div class="grid2">
        <div class="campo"><label>{{ t('idioma') }}</label>
          <select v-model="c.idioma"><option value="es">Español</option><option value="en">English</option></select>
        </div>
        <div class="campo"><label>{{ t('token_cliente') }}</label>
          <div class="row">
            <input v-model="c.token_cliente" style="flex: 1">
            <button class="btn" @click="copiaToken">⧉</button>
          </div>
        </div>
      </div>

      <label>{{ t('modo_acceso') }}</label>
      <select v-model="c.modo_acceso">
        <option value="local">{{ t('local') }}</option>
        <option value="ad">{{ t('ad') }}</option>
      </select>

      <div v-if="c.modo_acceso === 'ad'" style="margin-top: 8px">
        <div class="grid2">
          <div class="campo"><label>{{ t('ad_url') }}</label><input v-model="c.ad_url" placeholder="ldap://dc1.empresa.local:389"></div>
          <div class="campo"><label>{{ t('ad_base') }}</label><input v-model="c.ad_base_dn" placeholder="DC=empresa,DC=local"></div>
          <div class="campo"><label>{{ t('ad_dom') }}</label><input v-model="c.ad_dominio" placeholder="empresa.local"></div>
          <div class="campo"><label>{{ t('ad_group') }}</label><input v-model="c.ad_group" placeholder="Inventario-Admins"></div>
          <div class="campo"><label>{{ t('ad_bind_user') }}</label><input v-model="c.ad_bind_user" placeholder="cn=svc,cn=Users,DC=..."></div>
          <div class="campo"><label>{{ t('ad_bind_pass') }}</label><input v-model="c.ad_bind_password" type="password"></div>
        </div>
      </div>
    </div>

    <div class="panel">
      <h3>{{ t('ssl') }}</h3>
      <label class="row" style="gap: 8px"><input v-model="c.ssl_activo" type="checkbox" true-value="1" false-value="0"> {{ t('ssl_activo') }}</label>
      <div class="grid2">
        <div class="campo"><label>{{ t('ssl_cert') }}</label><input v-model="c.ssl_cert"></div>
        <div class="campo"><label>{{ t('ssl_key') }}</label><input v-model="c.ssl_key"></div>
        <div class="campo"><label>{{ t('ssl_port') }}</label><input v-model="c.ssl_port" placeholder="443"></div>
      </div>
    </div>

    <button class="btn primary" @click="guardar">{{ t('guardar_config') }}</button>
  </template>
</template>
