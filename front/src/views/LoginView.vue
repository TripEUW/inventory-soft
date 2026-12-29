<script setup>
import { ref } from 'vue';
import { t } from '../i18n.js';

const emit = defineEmits(['login', 'error']);
const usuario = ref('admin');
const password = ref('');
const cargando = ref(false);
const error = ref('');

async function enviar() {
  error.value = '';
  cargando.value = true;
  try {
    await emit('login', usuario.value, password.value);
  } catch (e) {
    error.value = e.message || t('mal_login');
  } finally {
    cargando.value = false;
  }
}
</script>

<template>
  <div class="login">
    <form class="caja" @submit.prevent="enviar">
      <div class="logo">◫</div>
      <h2>{{ t('app') }}</h2>
      <p class="muted small" style="margin: 4px 0 20px">{{ t('login') }}</p>
      <label for="u">{{ t('usuario') }}</label>
      <input id="u" v-model="usuario" autocomplete="username" required>
      <label for="p">{{ t('password') }}</label>
      <input id="p" v-model="password" type="password" autocomplete="current-password" required>
      <button class="btn primary" style="width: 100%; justify-content: center; margin-top: 20px" :disabled="cargando">
        <span v-if="cargando" class="spinner" style="border-top-color:#fff;border-color:#ffffff55"></span>
        {{ t('entrar') }}
      </button>
      <div class="err small" style="margin-top: 10px; min-height: 18px">{{ error }}</div>
    </form>
  </div>
</template>
