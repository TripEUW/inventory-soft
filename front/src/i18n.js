// Textos de la interfaz (es / en)
import { reactive } from 'vue';

export const TEXTOS = {
  es: {
    app: 'Inventory-soft', subtitulo: 'Inventario de equipos y software', login: 'Consola de administración',
    usuario: 'Usuario', password: 'Contraseña', entrar: 'Entrar', salir: 'Salir', mal_login: 'Usuario o contraseña incorrectos',
    resumen: 'Resumen', equipos: 'Equipos', software: 'Software', grupos: 'Grupos', reglas: 'Reglas', cves: 'CVEs',
    ordenes: 'Colas', usuarios: 'Usuarios', config: 'Configuración',
    general: 'Estado general del inventario', actualizar: 'Actualizar', equipos_n: 'Equipos', sw_distinto: 'Software distinto',
    reglas_activas: 'Reglas activas', ord_pend: 'Colas pendientes', cves_conocidos: 'CVEs conocidos', usuarios_n: 'Usuarios',
    actividad: 'Actividad reciente', sin_actividad: 'Sin actividad todavía',
    buscar_equipos: 'Buscar por nombre, IP, SO, grupo…', buscar_software: 'Buscar software…',
    sin_equipos: 'No hay equipos. Copia el token de cliente en Configuración y ejecuta el agente.',
    sin_software: 'Sin software inventariado', ver: 'Ver', nombre: 'Nombre', version: 'Versión', fabricante: 'Fabricante',
    equipos_col: 'Equipos', cves_col: 'CVEs', sistema: 'Sistema', grupo: 'Grupo', ip: 'IP', usuario_col: 'Usuario',
    ultima_conexion: 'Última conexión', oficial: 'Oficial', promocionar: 'Promocionar Versión',
    promocionar_ok: 'Versión {v} promocionada como oficial. {n} equipos se actualizarán.',
    ctx_ayuda: 'Clic derecho sobre una versión para promocionarla como oficial',
    conflicto: 'varias versiones', software_base: 'Software base (todos los equipos)', nuevo_grupo: 'Nuevo grupo',
    crear_grupo: 'Crear grupo', anadir_base: 'Añadir a base', anadir_sw: 'Añadir software', eliminar: 'Eliminar',
    nueva_regla: 'Nueva regla', tipo: 'Tipo', bloqueo: 'Bloqueo (desinstalar si se detecta)', version_valida: 'Versión válida (actualizar el resto)',
    accion: 'Acción', desinstalar: 'Desinstalar', actualizar_btn: 'Actualizar', activa: 'Activa', sin_reglas: 'No hay reglas definidas',
    cves_titulo: 'Vulnerabilidades (CVEs)', sincronizar: 'Sincronizar con Microsoft', sincronizando: 'Sincronizando…',
    sin_cves: 'No hay CVEs sincronizados. Pulsa «Sincronizar con Microsoft».', severidad: 'Severidad', afectado: 'Software afectado',
    mitigacion: 'Mitigación', sin_ordenes: 'Sin acciones en cola', estado: 'Estado', accion_col: 'Acción', motivo: 'Motivo', fecha: 'Fecha',
    usuarios_titulo: 'Usuarios de acceso', nuevo_usuario: 'Nuevo usuario', editar: 'Editar', eliminar_u: 'Eliminar',
    email: 'Correo electrónico', rol: 'Rol', origen: 'Origen', ultimo_acceso: 'Último acceso', guardar: 'Guardar',
    cambiar_pw: 'Cambiar contraseña', config_titulo: 'Configuración', idioma: 'Idioma', modo_acceso: 'Modo de acceso',
    local: 'Local (usuarios de la aplicación)', ad: 'Directorio Activo', ad_url: 'URL del servidor LDAP (ldap://servidor:389)',
    ad_base: 'Base DN', ad_dom: 'Dominio (para usuario@dominio)', ad_group: 'Grupo que da acceso',
    ad_bind_user: 'Usuario de enlace (opcional)', ad_bind_pass: 'Contraseña de enlace', token_cliente: 'Token de cliente',
    ssl: 'Certificado SSL', ssl_activo: 'Activar HTTPS en el puerto 443', ssl_cert: 'Ruta del certificado (.pem/.crt)',
    ssl_key: 'Ruta de la clave privada (.key)', ssl_port: 'Puerto HTTPS', guardar_config: 'Guardar configuración',
    guardado: 'Guardado', error: 'Error', confirmar: '¿Seguro?', cancelar: 'Cancelar', cerrar: 'Cerrar',
    sin_grupo: '— Sin grupo —', primera_conexion: 'Primera conexión', arquitectura: 'Arquitectura', serie: 'Nº de serie',
    cpu: 'CPU', ram_disco: 'RAM / Disco', sw_instalado: 'Software instalado', ordenes_m: 'Cola de acciones', sin_sw: 'Sin software',
    etiqueta: 'Etiqueta', activo: 'Activo', revocado: 'Revocado', revocar: 'Revocar', activar: 'Activar',
    base_todos: 'El software base se instala en todos los equipos; cada equipo recibe además el de su grupo.',
    sin_grupos: 'Crea un grupo para asignar software específico', sin_asignar: 'Sin software asignado',
    si: 'Sí', no: 'No', lectura: 'Lectura', admin: 'Administrador', copiado: 'Copiado al portapapeles',
    version_objetivo: 'Versión objetivo (vacío = última)', sin_datos: 'Sin datos', total: 'Total', disco: 'disco',
  },
  en: {
    app: 'Inventory-soft', subtitulo: 'Hardware and software inventory', login: 'Administration console',
    usuario: 'User', password: 'Password', entrar: 'Sign in', salir: 'Sign out', mal_login: 'Incorrect user or password',
    resumen: 'Overview', equipos: 'Computers', software: 'Software', grupos: 'Groups', reglas: 'Rules', cves: 'CVEs',
    ordenes: 'Queues', usuarios: 'Users', config: 'Settings',
    general: 'Inventory overview', actualizar: 'Refresh', equipos_n: 'Computers', sw_distinto: 'Distinct software',
    reglas_activas: 'Active rules', ord_pend: 'Pending queues', cves_conocidos: 'Known CVEs', usuarios_n: 'Users',
    actividad: 'Recent activity', sin_actividad: 'No activity yet',
    buscar_equipos: 'Search by name, IP, OS, group…', buscar_software: 'Search software…',
    sin_equipos: 'No computers. Copy the client token in Settings and run the agent.',
    sin_software: 'No software inventoried', ver: 'View', nombre: 'Name', version: 'Version', fabricante: 'Publisher',
    equipos_col: 'Computers', cves_col: 'CVEs', sistema: 'System', grupo: 'Group', ip: 'IP', usuario_col: 'User',
    ultima_conexion: 'Last connection', oficial: 'Official', promocionar: 'Promote Version',
    promocionar_ok: 'Version {v} promoted as official. {n} computers will be updated.',
    ctx_ayuda: 'Right-click a version to promote it as official',
    conflicto: 'several versions', software_base: 'Base software (all computers)', nuevo_grupo: 'New group',
    crear_grupo: 'Create group', anadir_base: 'Add to base', anadir_sw: 'Add software', eliminar: 'Delete',
    nueva_regla: 'New rule', tipo: 'Type', bloqueo: 'Block (uninstall if detected)', version_valida: 'Valid version (update the rest)',
    accion: 'Action', desinstalar: 'Uninstall', actualizar_btn: 'Update', activa: 'Active', sin_reglas: 'No rules defined',
    cves_titulo: 'Vulnerabilities (CVEs)', sincronizar: 'Sync with Microsoft', sincronizando: 'Syncing…',
    sin_cves: 'No CVEs synced yet. Press "Sync with Microsoft".', severidad: 'Severity', afectado: 'Affected software',
    mitigacion: 'Mitigation', sin_ordenes: 'No actions queued', estado: 'Status', accion_col: 'Action', motivo: 'Reason', fecha: 'Date',
    usuarios_titulo: 'Access users', nuevo_usuario: 'New user', editar: 'Edit', eliminar_u: 'Delete',
    email: 'Email', rol: 'Role', origen: 'Source', ultimo_acceso: 'Last access', guardar: 'Save',
    cambiar_pw: 'Change password', config_titulo: 'Settings', idioma: 'Language', modo_acceso: 'Access mode',
    local: 'Local (application users)', ad: 'Active Directory', ad_url: 'LDAP server URL (ldap://server:389)',
    ad_base: 'Base DN', ad_dom: 'Domain (user@domain)', ad_group: 'Group that grants access',
    ad_bind_user: 'Bind user (optional)', ad_bind_pass: 'Bind password', token_cliente: 'Client token',
    ssl: 'SSL certificate', ssl_activo: 'Enable HTTPS on port 443', ssl_cert: 'Certificate path (.pem/.crt)',
    ssl_key: 'Private key path (.key)', ssl_port: 'HTTPS port', guardar_config: 'Save settings',
    guardado: 'Saved', error: 'Error', confirmar: 'Are you sure?', cancelar: 'Cancel', cerrar: 'Close',
    sin_grupo: '— No group —', primera_conexion: 'First connection', arquitectura: 'Architecture', serie: 'Serial number',
    cpu: 'CPU', ram_disco: 'RAM / Disk', sw_instalado: 'Installed software', ordenes_m: 'Action queue', sin_sw: 'No software',
    etiqueta: 'Label', activo: 'Active', revocado: 'Revoked', revocar: 'Revoke', activar: 'Activate',
    base_todos: 'Base software is installed on every computer; each computer also receives its group software.',
    sin_grupos: 'Create a group to assign specific software', sin_asignar: 'No software assigned',
    si: 'Yes', no: 'No', lectura: 'Read-only', admin: 'Administrator', copiado: 'Copied to clipboard',
    version_objetivo: 'Target version (empty = latest)', sin_datos: 'No data', total: 'Total', disco: 'disk',
  },
};

export const idioma = reactive({ lang: localStorage.getItem('ocsw_lang') || 'es' });

export function t(clave, vars = {}) {
  const s = (TEXTOS[idioma.lang] && TEXTOS[idioma.lang][clave]) || TEXTOS.es[clave] || clave;
  return s.replace(/\{(\w+)\}/g, (_, n) => vars[n] ?? '');
}

export function cambiaIdioma(lang) {
  idioma.lang = lang === 'en' ? 'en' : 'es';
  localStorage.setItem('ocsw_lang', idioma.lang);
  document.documentElement.lang = idioma.lang;
}
