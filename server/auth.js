// Autenticación: usuarios locales (scrypt) o validación contra Active Directory (LDAP).
const crypto = require('crypto');
const { Client } = require('ldapts');
const { q, one, run, getAjustes } = require('./db');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(String(pw), salt, 32).toString('hex');
  return `scrypt$${salt}$${h}`;
}
function verificaPassword(pw, stored) {
  if (!stored) return false;
  const [alg, salt, h] = stored.split('$');
  if (alg !== 'scrypt') return false;
  const calc = crypto.scryptSync(String(pw), salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(h, 'hex'));
}

// Valida usuario/contraseña contra el Directorio Activo y comprueba pertenencia al grupo configurado
async function validaAd(usuario, password) {
  const a = await getAjustes();
  const url = a.ad_url, base = a.ad_base_dn, dominio = a.ad_dominio || '';
  if (!url || !base) throw new Error('Active Directory no está configurado');
  const bindUser = a.ad_bind_user && a.ad_bind_password ? a.ad_bind_user : null;
  const upn = usuario.includes('@') ? usuario : (dominio ? `${usuario}@${dominio}` : usuario);

  const client = new Client({ url, timeout: 8000, connectTimeout: 8000 });
  try {
    // 1) Bind con la cuenta del usuario para validar credenciales
    await client.bind(upn, password);
    // 2) Buscar el usuario y sus grupos
    const { searchEntries } = await client.search(base, {
      scope: 'sub',
      filter: `(|(userPrincipalName=${upn})(sAMAccountName=${usuario}))`,
      attributes: ['displayName', 'mail', 'memberOf'],
    });
    const entrada = searchEntries[0];
    if (!entrada) throw new Error('Usuario no encontrado en el directorio');
    const grupos = Array.isArray(entrada.memberOf) ? entrada.memberOf : [entrada.memberOf].filter(Boolean);
    const requerido = (a.ad_group || '').toLowerCase();
    const ok = !requerido || grupos.some(g => g.toLowerCase().includes(`cn=${requerido}`) || g.toLowerCase().includes(requerido));
    if (!ok) throw new Error(`El usuario no pertenece al grupo ${a.ad_group}`);
    return {
      usuario: usuario,
      nombre: entrada.displayName || usuario,
      email: entrada.mail || null,
      rol: 'admin',
      origen: 'ad',
    };
  } finally {
    await client.unbind().catch(() => {});
  }
}

async function crearSesion(usuario, usuarioId = null, dias = 7) {
  const token = crypto.randomBytes(32).toString('hex');
  await run('INSERT INTO sesiones (token, usuario_id, usuario, expira) VALUES (?,?,?,DATE_ADD(NOW(), INTERVAL ? DAY))', [token, usuarioId, usuario, dias]);
  return token;
}

async function sesionValida(token) {
  if (!token) return null;
  const s = await one('SELECT s.token, s.usuario, s.usuario_id, u.rol, u.nombre, u.email, u.activo FROM sesiones s LEFT JOIN usuarios u ON u.id=s.usuario_id WHERE s.token=? AND s.expira > NOW()', [token]);
  if (!s) return null;
  if (s.usuario_id && s.activo === 0) return null;
  return s;
}

async function cierraSesion(token) {
  if (token) await run('DELETE FROM sesiones WHERE token=?', [token]);
}

// Garantiza que exista un administrador inicial
async function aseguraAdmin() {
  const n = (await one('SELECT COUNT(*) c FROM usuarios')).c;
  if (n === 0) {
    await run("INSERT INTO usuarios (usuario, nombre, email, password_hash, rol, activo, origen) VALUES ('admin','Administrador',NULL,?,'admin',1,'local')", [hashPassword(process.env.OCSWEB_ADMIN_PASS || 'admin')]);
  }
}

module.exports = { hashPassword, verificaPassword, validaAd, crearSesion, sesionValida, cierraSesion, aseguraAdmin };
