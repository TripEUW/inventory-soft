// API REST + servidor de la interfaz web (MariaDB/MySQL)
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const db = require('./db');
const { q, one, run, initDb, getAjustes, setAjuste, log, siguienteOrden, registrarMaquina, aplicarMitigacionMasiva } = db;
const { sincronizarCves } = require('./cve');
const auth = require('./auth');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'");
  next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Límite simple de intentos de login por usuario/IP (evita fuerza bruta)
const intentos = new Map();
const MAX_INTENTOS = 10;
const VENTANA_MS = 10 * 60 * 1000;
function bloqueadoPorIntentos(clave) {
  const r = intentos.get(clave);
  if (!r) return false;
  if (Date.now() - r.desde > VENTANA_MS) { intentos.delete(clave); return false; }
  return r.n >= MAX_INTENTOS;
}
function anotaIntentoFallido(clave) {
  const r = intentos.get(clave);
  if (!r || Date.now() - r.desde > VENTANA_MS) intentos.set(clave, { n: 1, desde: Date.now() });
  else r.n++;
}
function limpiaIntentos(clave) { intentos.delete(clave); }

const PORT = Number(process.env.PORT || 3300);
const sessions = new Set(); // sesiones de socket en memoria (compatibilidad)

// ---------- Login (local o Active Directory) ----------
app.use('/api', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

app.post('/api/login', async (req, res) => {
  try {
    const usuario = String(req.body.usuario || 'admin').trim();
    const password = String(req.body.password || '');
    const clave = usuario.toLowerCase() + '|' + (req.ip || '');
    if (bloqueadoPorIntentos(clave)) return res.status(429).json({ error: 'Demasiados intentos fallidos. Espera unos minutos.' });
    const ajustes = await getAjustes();
    const modo = ajustes.modo_acceso || 'local';

    let info;
    if (modo === 'ad') {
      try {
        info = await auth.validaAd(usuario, password);
      } catch (e) {
        anotaIntentoFallido(clave);
        return res.status(401).json({ error: e.message });
      }
      await run(`INSERT INTO usuarios (usuario, nombre, email, rol, activo, origen) VALUES (?,?,?,'admin',1,'ad')
        ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), email=COALESCE(VALUES(email), email)`, [info.usuario, info.nombre, info.email]);
      const u = await one('SELECT id FROM usuarios WHERE usuario=?', [info.usuario]);
      limpiaIntentos(clave);
      const token = await auth.crearSesion(info.usuario, u.id);
      await run('UPDATE usuarios SET ultimo_acceso=NOW() WHERE id=?', [u.id]);
      return res.json({ token, usuario: info.usuario, nombre: info.nombre, rol: info.rol, origen: 'ad' });
    }

    const u = await one('SELECT * FROM usuarios WHERE usuario=?', [usuario]);
    if (!u || !u.activo || !auth.verificaPassword(password, u.password_hash)) {
      anotaIntentoFallido(clave);
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
    limpiaIntentos(clave);
    const token = await auth.crearSesion(u.usuario, u.id);
    await run('UPDATE usuarios SET ultimo_acceso=NOW() WHERE id=?', [u.id]);
    res.json({ token, usuario: u.usuario, nombre: u.nombre, rol: u.rol, origen: 'local' });
  } catch (e) {
    console.error('Error en /api/login:', e.message);
    res.status(500).json({ error: 'Error interno' });
  }
});

app.post('/api/logout', async (req, res) => {
  const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  await auth.cierraSesion(t);
  res.json({ ok: true });
});

app.get('/api/me', async (req, res) => {
  const s = await auth.sesionValida((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
  if (!s) return res.status(401).json({ error: 'Sesión no válida' });
  res.json({ usuario: s.usuario, nombre: s.nombre, rol: s.rol || 'admin', email: s.email });
});

// ---------- Autenticación de la consola ----------
async function requireAdmin(req, res, next) {
  const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const s = await auth.sesionValida(t);
  if (!s) return res.status(401).json({ error: 'Sesión no válida' });
  if ((s.rol || '') !== 'admin') return res.status(403).json({ error: 'Se requiere rol de administrador' });
  req.sesion = s;
  next();
}

// ---------- Autenticación de clientes (token de servidor) ----------
async function requireAgent(req, res, next) {
  const t = req.headers['x-ocs-token'] || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const row = t ? await one('SELECT id FROM tokens WHERE token=? AND activo=1', [t]) : null;
  if (!row) return res.status(401).json({ error: 'Token no válido o desactivado' });
  await run('UPDATE tokens SET ultimo_uso=NOW() WHERE id=?', [row.id]);
  req.tokenId = row.id;
  next();
}

// ---------- API de clientes ----------
app.post('/api/inventory', requireAgent, async (req, res) => {
  try {
    const r = await registrarMaquina(req.body, req.tokenId);
    res.json({ ok: true, maquina_id: r.maquina_id, ordenes: r.ordenes });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/orders/:id/result', requireAgent, async (req, res) => {
  const o = await one(`SELECT o.*, m.token_id FROM ordenes o JOIN maquinas m ON m.id=o.maquina_id WHERE o.id=?`, [req.params.id]);
  if (!o) return res.status(404).json({ error: 'Orden no encontrada' });
  if (o.token_id !== req.tokenId) return res.status(403).json({ error: 'La orden no pertenece a este cliente' });
  await run("UPDATE ordenes SET estado=?, resultado=?, ejecutada=NOW() WHERE id=?", [req.body.estado === 'fallida' ? 'fallida' : 'ejecutada', req.body.resultado || null, o.id]);
  res.json({ ok: true });
});

// ---------- Consola ----------
app.use('/api/admin', requireAdmin);

app.get('/api/admin/resumen', async (req, res) => {
  const c = async (sql, ...a) => (await one(sql, a)).c;
  res.json({
    equipos: await c('SELECT COUNT(*) c FROM maquinas'),
    software: await c('SELECT COUNT(DISTINCT nombre) c FROM software'),
    grupos: await c('SELECT COUNT(*) c FROM grupos'),
    reglas: await c('SELECT COUNT(*) c FROM reglas WHERE activa=1'),
    ordenes_pendientes: await c("SELECT COUNT(*) c FROM ordenes WHERE estado='pendiente'"),
    cves: await c('SELECT COUNT(*) c FROM cve'),
    usuarios: await c('SELECT COUNT(*) c FROM usuarios'),
    eventos: await q('SELECT * FROM eventos ORDER BY id DESC LIMIT 12'),
  });
});

// Equipos
app.get('/api/admin/maquinas', async (req, res) => {
  const filtro = `%${(req.query.q || '').toLowerCase()}%`;
  const rows = await q(`SELECT m.*, (SELECT COUNT(*) FROM maquina_software ms WHERE ms.maquina_id=m.id) AS num_software
    FROM maquinas m
    WHERE ? = '%%' OR LOWER(CONCAT_WS(' ', m.nombre, m.ip, m.so, m.grupo, m.usuario)) LIKE ?
    ORDER BY m.nombre`, [filtro, filtro]);
  res.json(rows);
});

app.get('/api/admin/maquinas/:id', async (req, res) => {
  const m = await one('SELECT * FROM maquinas WHERE id=?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Equipo no encontrado' });
  m.software = await q(`SELECT s.id, s.nombre, s.version, s.fabricante, ms.instalado_el FROM maquina_software ms JOIN software s ON s.id=ms.software_id WHERE ms.maquina_id=? ORDER BY s.nombre, s.version`, [m.id]);
  m.ordenes = await q('SELECT * FROM ordenes WHERE maquina_id=? ORDER BY id DESC', [m.id]);
  res.json(m);
});

app.put('/api/admin/maquinas/:id', async (req, res) => {
  const m = await one('SELECT * FROM maquinas WHERE id=?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Equipo no encontrado' });
  const grupo = req.body.grupo ?? m.grupo;
  await run('UPDATE maquinas SET grupo=? WHERE id=?', [grupo || null, m.id]);
  if ((grupo || null) !== (m.grupo || null)) await recalcularGrupo(m.id, grupo);
  res.json({ ok: true });
});

async function recalcularGrupo(maquina_id, grupoNombre) {
  const tiene = await q(`SELECT s.nombre, s.version FROM maquina_software ms JOIN software s ON s.id=ms.software_id WHERE ms.maquina_id=?`, [maquina_id]);
  const base = await q(`SELECT s.nombre, s.version FROM base_software b JOIN software s ON s.id=b.software_id`);
  const g = grupoNombre ? await one('SELECT id FROM grupos WHERE lower(nombre)=lower(?)', [grupoNombre]) : null;
  const delGrupo = g ? await q(`SELECT s.nombre, s.version FROM grupo_software gs JOIN software s ON s.id=gs.software_id WHERE gs.grupo_id=?`, [g.id]) : [];
  for (const d of [...base, ...delGrupo]) {
    const ok = tiene.some(t => t.nombre.toLowerCase() === d.nombre.toLowerCase() && t.version === d.version);
    if (!ok) await siguienteOrden(maquina_id, 'instalar', d.nombre, d.version, g && delGrupo.includes(d) ? `Software del grupo ${grupoNombre}` : 'Software base', 'grupo');
  }
}

// Software (listado agrupado por nombre con sus versiones y equipos)
app.get('/api/admin/software', async (req, res) => {
  const filtro = `%${(req.query.q || '').toLowerCase()}%`;
  const rows = await q(`SELECT s.id, s.nombre, s.version, s.fabricante,
      (SELECT COUNT(*) FROM maquina_software ms WHERE ms.software_id=s.id) AS equipos,
      (SELECT COUNT(*) FROM cve_software cs JOIN cve c ON c.id=cs.cve_id WHERE cs.software_id=s.id) AS cves,
      (SELECT version FROM reglas r WHERE r.tipo='version_valida' AND r.software=s.nombre AND r.activa=1 LIMIT 1) AS version_oficial
    FROM software s
    WHERE ? = '%%' OR LOWER(s.nombre) LIKE ?
    ORDER BY s.nombre, s.version`, [filtro, filtro]);
  res.json(rows);
});

app.post('/api/admin/software', async (req, res) => {
  const nombre = String(req.body.nombre || '').trim();
  const version = String(req.body.version || '').trim();
  if (!nombre || !version) return res.status(400).json({ error: 'Nombre y versión obligatorios' });
  await run('INSERT INTO software (nombre, version, fabricante) VALUES (?,?,?) ON DUPLICATE KEY UPDATE nombre=nombre', [nombre, version, req.body.fabricante || null]);
  const s = await one('SELECT id FROM software WHERE nombre=? AND version=?', [nombre, version]);
  res.json({ ok: true, id: s.id });
});

// Promocionar versión: marca una versión como oficial y ordena actualizar al resto de equipos
app.post('/api/admin/software/:id/promocionar', async (req, res) => {
  const sw = await one('SELECT * FROM software WHERE id=?', [req.params.id]);
  if (!sw) return res.status(404).json({ error: 'Software no encontrado' });
  await run(`INSERT INTO reglas (tipo, software, version, accion, nota) VALUES ('version_valida', ?, ?, 'actualizar', 'Versión promocionada desde el listado de software')
    ON DUPLICATE KEY UPDATE version=VALUES(version), activa=1, nota=VALUES(nota)`, [sw.nombre, sw.version]);
  const filas = await q(`SELECT DISTINCT ms.maquina_id FROM maquina_software ms JOIN software s ON s.id=ms.software_id WHERE s.nombre=? AND s.version<>?`, [sw.nombre, sw.version]);
  for (const f of filas) await siguienteOrden(f.maquina_id, 'actualizar', sw.nombre, sw.version, `Versión oficial promocionada: ${sw.nombre} ${sw.version}`, 'conflicto');
  await log('version', `Versión ${sw.version} promocionada como oficial para ${sw.nombre}; ${filas.length} equipos a actualizar`);
  res.json({ ok: true, equipos: filas.length, nombre: sw.nombre, version: sw.version });
});

// Reglas
app.get('/api/admin/reglas', async (req, res) => res.json(await q('SELECT * FROM reglas ORDER BY tipo, software')));
app.post('/api/admin/reglas', async (req, res) => {
  const { tipo, software, version, accion, nota } = req.body;
  if (!['bloqueo', 'version_valida'].includes(tipo) || !software) return res.status(400).json({ error: 'Tipo o software no válido' });
  if (tipo === 'version_valida' && !version) return res.status(400).json({ error: 'Indica la versión válida' });
  await run(`INSERT INTO reglas (tipo, software, version, accion, nota) VALUES (?,?,?,?,?)
    ON DUPLICATE KEY UPDATE version=VALUES(version), accion=VALUES(accion), nota=VALUES(nota), activa=1`, [tipo, software, version || null, accion || 'desinstalar', nota || null]);
  await log('regla', `Regla ${tipo} para ${software}${version ? ' ' + version : ''} creada`);
  res.json({ ok: true });
});
app.patch('/api/admin/reglas/:id', async (req, res) => { await run('UPDATE reglas SET activa=? WHERE id=?', [req.body.activa ? 1 : 0, req.params.id]); res.json({ ok: true }); });
app.delete('/api/admin/reglas/:id', async (req, res) => { await run('DELETE FROM reglas WHERE id=?', [req.params.id]); res.json({ ok: true }); });

// Grupos y software base
app.get('/api/admin/grupos', async (req, res) => {
  const grupos = await q('SELECT * FROM grupos ORDER BY nombre');
  for (const g of grupos) {
    g.software = await q(`SELECT s.id, s.nombre, s.version FROM grupo_software gs JOIN software s ON s.id=gs.software_id WHERE gs.grupo_id=? ORDER BY s.nombre`, [g.id]);
    g.equipos = (await one('SELECT COUNT(*) c FROM maquinas WHERE lower(grupo)=lower(?)', [g.nombre])).c;
  }
  const base = await q(`SELECT s.id, s.nombre, s.version FROM base_software b JOIN software s ON s.id=b.software_id ORDER BY s.nombre`);
  res.json({ grupos, base });
});
app.post('/api/admin/grupos', async (req, res) => {
  const nombre = String(req.body.nombre || '').trim();
  if (!nombre) return res.status(400).json({ error: 'Nombre obligatorio' });
  await run('INSERT INTO grupos (nombre, descripcion) VALUES (?,?) ON DUPLICATE KEY UPDATE descripcion=VALUES(descripcion)', [nombre, req.body.descripcion || null]);
  res.json({ ok: true });
});
app.delete('/api/admin/grupos/:id', async (req, res) => { await run('DELETE FROM grupos WHERE id=?', [req.params.id]); res.json({ ok: true }); });
app.post('/api/admin/grupos/:id/software', async (req, res) => { await run('INSERT IGNORE INTO grupo_software (grupo_id, software_id) VALUES (?,?)', [req.params.id, req.body.software_id]); res.json({ ok: true }); });
app.delete('/api/admin/grupos/:id/software/:sw', async (req, res) => { await run('DELETE FROM grupo_software WHERE grupo_id=? AND software_id=?', [req.params.id, req.params.sw]); res.json({ ok: true }); });
app.post('/api/admin/base', async (req, res) => { await run('INSERT IGNORE INTO base_software (software_id) VALUES (?)', [req.body.software_id]); res.json({ ok: true }); });
app.delete('/api/admin/base/:sw', async (req, res) => { await run('DELETE FROM base_software WHERE software_id=?', [req.params.sw]); res.json({ ok: true }); });

// Órdenes
app.get('/api/admin/ordenes', async (req, res) => {
  res.json(await q(`SELECT o.*, m.nombre AS maquina FROM ordenes o JOIN maquinas m ON m.id=o.maquina_id ORDER BY o.id DESC LIMIT 300`));
});
app.post('/api/admin/ordenes', async (req, res) => {
  const { maquina_id, tipo, software, version, motivo } = req.body;
  if (!maquina_id || !tipo || !software) return res.status(400).json({ error: 'Datos incompletos' });
  if (!['instalar', 'desinstalar', 'actualizar'].includes(tipo)) return res.status(400).json({ error: 'Tipo no válido' });
  if (!(await one('SELECT id FROM maquinas WHERE id=?', [maquina_id]))) return res.status(404).json({ error: 'Equipo no encontrado' });
  const id = await siguienteOrden(maquina_id, tipo, software, version, motivo || 'Orden manual', 'manual');
  res.json({ ok: true, id });
});

// CVEs
app.get('/api/admin/cves', async (req, res) => {
  const cves = await q(`SELECT c.*, (SELECT COUNT(DISTINCT ms.maquina_id) FROM cve_software cs JOIN maquina_software ms ON ms.software_id=cs.software_id WHERE cs.cve_id=c.id) AS equipos_afectados
    FROM cve c ORDER BY COALESCE(c.cvss,0) DESC, c.id`);
  for (const c of cves) {
    c.software_afectado = await q(`SELECT s.nombre, s.version, COUNT(DISTINCT ms.maquina_id) AS equipos
      FROM cve_software cs JOIN software s ON s.id=cs.software_id
      LEFT JOIN maquina_software ms ON ms.software_id=s.id
      WHERE cs.cve_id=? GROUP BY s.nombre, s.version`, [c.id]);
  }
  res.json(cves);
});
app.post('/api/admin/cves/sincronizar', async (req, res) => {
  try { res.json({ ok: true, ...(await sincronizarCves(req.body.software || null)) }); }
  catch (e) { res.status(502).json({ error: e.message }); }
});
app.post('/api/admin/cves/:id/mitigar', async (req, res) => {
  const { accion, version } = req.body;
  if (!['desinstalar', 'actualizar'].includes(accion)) return res.status(400).json({ error: 'Acción no válida' });
  res.json({ ok: true, ...(await aplicarMitigacionMasiva(req.params.id, accion, version)) });
});

// Tokens de cliente
app.get('/api/admin/tokens', async (req, res) => res.json(await q('SELECT * FROM tokens ORDER BY id DESC')));
app.post('/api/admin/tokens', async (req, res) => {
  const token = 'ocs_' + crypto.randomBytes(20).toString('hex');
  const r = await run('INSERT INTO tokens (token, etiqueta) VALUES (?,?)', [token, req.body.etiqueta || 'Cliente']);
  res.json({ ok: true, id: r.insertId, token });
});
app.patch('/api/admin/tokens/:id', async (req, res) => { await run('UPDATE tokens SET activo=? WHERE id=?', [req.body.activo ? 1 : 0, req.params.id]); res.json({ ok: true }); });
app.delete('/api/admin/tokens/:id', async (req, res) => { await run('DELETE FROM tokens WHERE id=?', [req.params.id]); res.json({ ok: true }); });

// Usuarios
app.get('/api/admin/usuarios', async (req, res) => {
  res.json(await q('SELECT id, usuario, nombre, email, rol, activo, origen, creado, ultimo_acceso FROM usuarios ORDER BY usuario'));
});
app.post('/api/admin/usuarios', async (req, res) => {
  const { usuario, nombre, email, password, rol } = req.body;
  if (!usuario || !password) return res.status(400).json({ error: 'Usuario y contraseña obligatorios' });
  if (await one('SELECT id FROM usuarios WHERE usuario=?', [usuario])) return res.status(409).json({ error: 'El usuario ya existe' });
  if (rol && !['admin', 'lectura'].includes(rol)) return res.status(400).json({ error: 'Rol no válido' });
  if (String(password).length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  await run('INSERT INTO usuarios (usuario, nombre, email, password_hash, rol, activo, origen) VALUES (?,?,?,?,?,1,\'local\')', [usuario, nombre || usuario, email || null, auth.hashPassword(password), rol || 'admin']);
  await log('usuario', `Usuario ${usuario} creado`);
  res.json({ ok: true });
});
app.put('/api/admin/usuarios/:id', async (req, res) => {
  const u = await one('SELECT * FROM usuarios WHERE id=?', [req.params.id]);
  if (!u) return res.status(404).json({ error: 'Usuario no encontrado' });
  const { nombre, email, rol, activo, password } = req.body;
  if (rol && !['admin', 'lectura'].includes(rol)) return res.status(400).json({ error: 'Rol no válido' });
  if (password && String(password).length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  await run('UPDATE usuarios SET nombre=?, email=?, rol=?, activo=? WHERE id=?', [nombre ?? u.nombre, email ?? u.email, rol ?? u.rol, activo === undefined ? u.activo : (activo ? 1 : 0), u.id]);
  if (password) await run('UPDATE usuarios SET password_hash=? WHERE id=?', [auth.hashPassword(password), u.id]);
  res.json({ ok: true });
});
app.delete('/api/admin/usuarios/:id', async (req, res) => {
  const u = await one('SELECT * FROM usuarios WHERE id=?', [req.params.id]);
  if (!u) return res.status(404).json({ error: 'Usuario no encontrado' });
  if (u.id === req.sesion.usuario_id) return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });
  await run('DELETE FROM sesiones WHERE usuario_id=?', [u.id]);
  await run('DELETE FROM usuarios WHERE id=?', [u.id]);
  await log('usuario', `Usuario ${u.usuario} eliminado`);
  res.json({ ok: true });
});

// Configuración
const CLAVES_CONFIG = ['idioma', 'modo_acceso', 'ad_url', 'ad_base_dn', 'ad_dominio', 'ad_group', 'ad_bind_user', 'ad_bind_password', 'ssl_activo', 'ssl_cert', 'ssl_key', 'ssl_port'];
app.get('/api/admin/config', async (req, res) => {
  const a = await getAjustes();
  const out = {};
  for (const k of CLAVES_CONFIG) out[k] = a[k] || '';
  out.ad_bind_password = out.ad_bind_password ? '********' : '';
  out.token_cliente = (await one('SELECT token FROM tokens WHERE activo=1 ORDER BY id DESC LIMIT 1'))?.token || '';
  res.json(out);
});
app.put('/api/admin/config', async (req, res) => {
  for (const k of CLAVES_CONFIG) {
    if (req.body[k] === undefined) continue;
    if (k === 'ad_bind_password' && req.body[k] === '********') continue; // no reenviar el valor enmascarado
    await setAjuste(k, req.body[k]);
  }
  if (req.body.token_cliente) await setAjuste('token_cliente', req.body.token_cliente);
  res.json({ ok: true });
});

// Eventos
app.get('/api/admin/eventos', async (req, res) => res.json(await q('SELECT * FROM eventos ORDER BY id DESC LIMIT 200')));

// ---------- SSL (puerto 443) ----------
function arrancaSsl() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(db.DATA_DIR, 'ssl.json'), 'utf8'));
    const server = https.createServer({ cert: fs.readFileSync(cfg.cert), key: fs.readFileSync(cfg.key) }, app);
    server.listen(cfg.port || 443, () => console.log(`HTTPS activo en el puerto ${cfg.port || 443}`));
  } catch (e) {
    console.log('HTTPS no activado:', e.message);
  }
}

app.use((req, res) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) return res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  res.status(404).json({ error: 'No encontrado' });
});

(async () => {
  await initDb();
  await auth.aseguraAdmin();
  const a = await getAjustes();
  http.createServer(app).listen(PORT, () => {
    console.log(`OCS Web Inventario escuchando en http://localhost:${PORT}`);
    console.log('Acceso inicial: usuario admin (contraseña: OCSWEB_ADMIN_PASS o la generada en el primer arranque)');
  });
  if (a.ssl_activo === '1' && a.ssl_cert && a.ssl_key) arrancaSsl();
})().catch(e => {
  console.error('No se pudo iniciar:', e.message);
  process.exit(1);
});
