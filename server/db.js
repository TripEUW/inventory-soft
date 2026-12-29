// Capa de base de datos (MariaDB/MySQL con mysql2/promise).
// La conexión se configura con variables de entorno o con data/db.json:
//   { "host":"localhost", "port":3306, "user":"inventory", "password":"...", "database":"inventoryDB" }
const path = require('path');
const fs = require('fs');
const mysql = require('mysql2/promise');

const DATA_DIR = process.env.OCSWEB_DATA || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

function leerConfig() {
  const f = path.join(DATA_DIR, 'db.json');
  let cfg = {};
  if (fs.existsSync(f)) { try { cfg = JSON.parse(fs.readFileSync(f, 'utf8')); } catch {} }
  return {
    host: process.env.OCSWEB_DB_HOST || cfg.host || '127.0.0.1',
    port: Number(process.env.OCSWEB_DB_PORT || cfg.port || 3306),
    user: process.env.OCSWEB_DB_USER || cfg.user || 'inventory',
    password: process.env.OCSWEB_DB_PASS || cfg.password || '',
    database: process.env.OCSWEB_DB_NAME || cfg.database || 'inventoryDB',
  };
}

let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...leerConfig(),
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: false,
      dateStrings: true,
      charset: 'utf8mb4',
    });
  }
  return pool;
}

// Ejecuta una consulta y devuelve las filas
async function q(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}
async function one(sql, params = []) {
  const rows = await q(sql, params);
  return rows[0] || null;
}
async function run(sql, params = []) {
  const [r] = await getPool().query(sql, params);
  return r;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(64) NOT NULL UNIQUE,
  nombre VARCHAR(128),
  email VARCHAR(190),
  password_hash VARCHAR(255) NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'admin',
  activo TINYINT NOT NULL DEFAULT 1,
  origen VARCHAR(20) NOT NULL DEFAULT 'local',
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_acceso DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sesiones (
  token CHAR(64) PRIMARY KEY,
  usuario_id INT NULL,
  usuario VARCHAR(64) NOT NULL,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira DATETIME NOT NULL,
  INDEX idx_expira (expira)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token VARCHAR(80) NOT NULL UNIQUE,
  etiqueta VARCHAR(128) NOT NULL,
  activo TINYINT NOT NULL DEFAULT 1,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_uso DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS maquinas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token_id INT NULL,
  uuid VARCHAR(128) NULL,
  nombre VARCHAR(190) NOT NULL UNIQUE,
  so VARCHAR(80),
  so_version VARCHAR(80),
  arquitectura VARCHAR(40),
  fabricante VARCHAR(128),
  modelo VARCHAR(190),
  num_serie VARCHAR(128),
  cpu VARCHAR(190),
  nucleos INT,
  ram_gb DOUBLE,
  disco_gb DOUBLE,
  ip VARCHAR(64),
  mac VARCHAR(64),
  usuario VARCHAR(128),
  grupo VARCHAR(190),
  ultima_conexion DATETIME NULL,
  primera_conexion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS software (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(190) NOT NULL,
  version VARCHAR(64) NOT NULL,
  fabricante VARCHAR(190) NULL,
  UNIQUE KEY uq_software (nombre, version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS maquina_software (
  maquina_id INT NOT NULL,
  software_id INT NOT NULL,
  instalado_el VARCHAR(32) NULL,
  PRIMARY KEY (maquina_id, software_id),
  CONSTRAINT fk_ms_m FOREIGN KEY (maquina_id) REFERENCES maquinas(id) ON DELETE CASCADE,
  CONSTRAINT fk_ms_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reglas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipo VARCHAR(20) NOT NULL,
  software VARCHAR(190) NOT NULL,
  version VARCHAR(64) NULL,
  accion VARCHAR(20) NOT NULL DEFAULT 'desinstalar',
  activa TINYINT NOT NULL DEFAULT 1,
  nota VARCHAR(255) NULL,
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_regla (tipo, software)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ordenes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  maquina_id INT NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  software VARCHAR(190) NOT NULL,
  version VARCHAR(64) NULL,
  motivo VARCHAR(255) NULL,
  origen VARCHAR(20) NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ejecutada DATETIME NULL,
  resultado TEXT NULL,
  INDEX idx_estado (estado),
  CONSTRAINT fk_ord_m FOREIGN KEY (maquina_id) REFERENCES maquinas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS grupos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(190) NOT NULL UNIQUE,
  descripcion VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS grupo_software (
  grupo_id INT NOT NULL,
  software_id INT NOT NULL,
  PRIMARY KEY (grupo_id, software_id),
  CONSTRAINT fk_gs_g FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  CONSTRAINT fk_gs_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS base_software (
  software_id INT PRIMARY KEY,
  CONSTRAINT fk_bs_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cve (
  id VARCHAR(32) PRIMARY KEY,
  descripcion TEXT,
  severidad VARCHAR(40),
  cvss DOUBLE,
  publicado VARCHAR(40),
  modificado VARCHAR(40),
  software VARCHAR(190),
  version VARCHAR(190),
  url VARCHAR(512),
  actualizado DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cve_software (
  cve_id VARCHAR(32) NOT NULL,
  software_id INT NOT NULL,
  PRIMARY KEY (cve_id, software_id),
  CONSTRAINT fk_cs_c FOREIGN KEY (cve_id) REFERENCES cve(id) ON DELETE CASCADE,
  CONSTRAINT fk_cs_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS eventos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tipo VARCHAR(40),
  texto VARCHAR(512),
  maquina_id INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ajustes (
  clave VARCHAR(64) PRIMARY KEY,
  valor TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

async function initDb() {
  await q('SELECT 1');
  for (const stmt of SCHEMA.split(/;\s*(?=CREATE TABLE)/).map(s => s.trim()).filter(Boolean)) {
    await q(stmt.replace(/;\s*$/, ''));
  }
}

// --- Ajustes ---
async function getAjustes() {
  const rows = await q('SELECT clave, valor FROM ajustes');
  const o = {};
  for (const r of rows) o[r.clave] = r.valor;
  return o;
}
async function setAjuste(clave, valor) {
  await run('INSERT INTO ajustes (clave, valor) VALUES (?,?) ON DUPLICATE KEY UPDATE valor=VALUES(valor)', [clave, String(valor ?? '')]);
}

async function log(tipo, texto, maquina_id = null) {
  await run('INSERT INTO eventos (tipo, texto, maquina_id) VALUES (?,?,?)', [tipo, String(texto).slice(0, 500), maquina_id]);
}

// --- Utilidades de dominio ---
function normalizaNombre(n) {
  return String(n || '').trim().replace(/\s+/g, ' ');
}

function versionCmp(a, b) {
  const pa = String(a || '').split(/[^0-9]+/).filter(Boolean).map(Number);
  const pb = String(b || '').split(/[^0-9]+/).filter(Boolean).map(Number);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

async function siguienteOrden(maquina_id, tipo, software, version, motivo, origen) {
  const dup = await one(`SELECT id FROM ordenes WHERE maquina_id=? AND tipo=? AND software=? AND COALESCE(version,'')=COALESCE(?,'') AND estado='pendiente'`, [maquina_id, tipo, software, version || '', motivo || '']);
  if (dup) return dup.id;
  const r = await run('INSERT INTO ordenes (maquina_id, tipo, software, version, motivo, origen) VALUES (?,?,?,?,?,?)', [maquina_id, tipo, software, version || null, motivo || null, origen || null]);
  return r.insertId;
}

// --- Registro de un equipo (API de clientes) ---
async function registrarMaquina(payload, tokenId) {
  const nombre = normalizaNombre(payload.nombre || payload.hostname);
  if (!nombre) throw new Error('Falta el nombre del equipo');

  const datos = [
    tokenId, payload.uuid || null, nombre, payload.so || null, payload.so_version || null,
    payload.arquitectura || null, payload.fabricante || null, payload.modelo || null, payload.num_serie || null,
    payload.cpu || null, payload.nucleos || null, payload.ram_gb || null, payload.disco_gb || null,
    payload.ip || null, payload.mac || null, payload.usuario || null, payload.grupo || null,
  ];

  const existente = await one('SELECT id FROM maquinas WHERE nombre = ?', [nombre]);
  let maquina_id;
  if (existente) {
    maquina_id = existente.id;
    await run(`UPDATE maquinas SET token_id=?, uuid=?, so=?, so_version=?, arquitectura=?, fabricante=?, modelo=?, num_serie=?,
      cpu=?, nucleos=?, ram_gb=?, disco_gb=?, ip=?, mac=?, usuario=?, grupo=?, ultima_conexion=NOW() WHERE id=?`, [...datos, maquina_id]);
  } else {
    const r = await run(`INSERT INTO maquinas (token_id, uuid, nombre, so, so_version, arquitectura, fabricante, modelo, num_serie,
      cpu, nucleos, ram_gb, disco_gb, ip, mac, usuario, grupo, ultima_conexion) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`, datos);
    maquina_id = r.insertId;
    await log('equipo', `Nuevo equipo registrado: ${nombre}`, maquina_id);
  }

  // --- Software inventariado ---
  const lista = Array.isArray(payload.software) ? payload.software : [];
  await run('DELETE FROM maquina_software WHERE maquina_id=?', [maquina_id]);
  const vistos = new Set();
  for (const item of lista) {
    const n = normalizaNombre(item.nombre);
    const v = String(item.version || '0.0.0').trim();
    if (!n) continue;
    const clave = n.toLowerCase() + '|' + v;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    await run('INSERT INTO software (nombre, version, fabricante) VALUES (?,?,?) ON DUPLICATE KEY UPDATE fabricante=COALESCE(VALUES(fabricante), fabricante)', [n, v, item.fabricante || null]);
    const sw = await one('SELECT id FROM software WHERE nombre=? AND version=?', [n, v]);
    await run('INSERT IGNORE INTO maquina_software (maquina_id, software_id, instalado_el) VALUES (?,?,?)', [maquina_id, sw.id, item.instalado_el || null]);
  }

  // --- Reglas sobre el inventario recibido ---
  const reglas = await q('SELECT * FROM reglas WHERE activa=1');
  for (const r of reglas.filter(x => x.tipo === 'bloqueo')) {
    const pat = r.software.toLowerCase();
    for (const item of lista) {
      const n = normalizaNombre(item.nombre).toLowerCase();
      if (n === pat || n.includes(pat)) {
        await siguienteOrden(maquina_id, 'desinstalar', item.nombre, item.version, `Regla de bloqueo: ${r.software} no está permitido`, 'regla');
      }
    }
  }
  for (const r of reglas.filter(x => x.tipo === 'version_valida')) {
    const pat = r.software.toLowerCase();
    const unicas = [...new Set(lista.map(i => normalizaNombre(i.nombre)).filter(n => n.toLowerCase() === pat || n.toLowerCase().includes(pat)))];
    for (const n of unicas) {
      const tiene = lista.some(i => normalizaNombre(i.nombre).toLowerCase() === n.toLowerCase() && String(i.version) === String(r.version));
      if (!tiene) await siguienteOrden(maquina_id, 'actualizar', n, r.version, `Versión oficial: ${r.software} ${r.version}`, 'regla');
    }
  }

  // --- Grupos de software: base + grupo del equipo ---
  const base = await q('SELECT s.nombre, s.version FROM base_software b JOIN software s ON s.id=b.software_id');
  const g = payload.grupo ? await one('SELECT id FROM grupos WHERE lower(nombre)=lower(?)', [payload.grupo]) : null;
  const delGrupo = g ? await q('SELECT s.nombre, s.version FROM grupo_software gs JOIN software s ON s.id=gs.software_id WHERE gs.grupo_id=?', [g.id]) : [];
  for (const d of [...base, ...delGrupo]) {
    const ok = lista.some(i => normalizaNombre(i.nombre).toLowerCase() === d.nombre.toLowerCase() && String(i.version) === String(d.version));
    if (!ok) await siguienteOrden(maquina_id, 'instalar', d.nombre, d.version, g && delGrupo.includes(d) ? `Software del grupo ${payload.grupo}` : 'Software base', 'grupo');
  }

  const ordenes = await q(`SELECT id, tipo, software, version, motivo FROM ordenes WHERE maquina_id=? AND estado='pendiente' ORDER BY id`, [maquina_id]);
  return { maquina_id, ordenes };
}

async function aplicarMitigacionMasiva(cveId, accion, versionObjetivo) {
  const filas = await q(`SELECT s.nombre, s.version, m.id AS maquina_id
    FROM cve c JOIN cve_software cs ON cs.cve_id=c.id
    JOIN software s ON s.id=cs.software_id
    JOIN maquina_software ms ON ms.software_id=s.id
    JOIN maquinas m ON m.id=ms.maquina_id
    WHERE c.id=?`, [cveId]);
  let n = 0;
  for (const f of filas) {
    if (accion === 'desinstalar') {
      await siguienteOrden(f.maquina_id, 'desinstalar', f.nombre, f.version, `Mitigación CVE ${cveId}: desinstalación masiva`, 'cve'); n++;
    } else if (accion === 'actualizar') {
      await siguienteOrden(f.maquina_id, 'actualizar', f.nombre, versionObjetivo || 'latest', `Mitigación CVE ${cveId}: actualización a ${versionObjetivo || 'última'}`, 'cve'); n++;
    }
  }
  await log('cve', `Mitigación ${accion} del CVE ${cveId} aplicada a ${n} equipos`, null);
  return { afectados: n };
}

module.exports = { getPool, q, one, run, initDb, getAjustes, setAjuste, log, versionCmp, normalizaNombre, registrarMaquina, siguienteOrden, aplicarMitigacionMasiva, DATA_DIR };
