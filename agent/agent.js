#!/usr/bin/env node
/*
 * Agente OCS Web · Inventario
 * -------------------------------------------------------------
 * - Recopila datos del equipo (SO, hardware, red, usuario, grupo, software).
 * - Envía el inventario al servidor con el token configurado (X-OCS-Token).
 * - Recibe y ejecuta las órdenes pendientes (desinstalar / instalar / actualizar).
 *
 * Uso:
 *   node agent.js --config config.json        (una pasada)
 *   node agent.js --config config.json --daemon  (se ejecuta al arrancar)
 *
 * Configuración (config.json):
 *   { "servidor": "http://servidor:3300", "token": "ocs_...", "grupo": "Administración", "intervalo_min": 60 }
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const args = process.argv.slice(2);
const cfgPath = args.includes('--config') ? args[args.indexOf('--config') + 1] : path.join(__dirname, 'config.json');
const daemon = args.includes('--daemon');

function cargarConfig() {
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  if (!cfg.servidor || !cfg.token) throw new Error('config.json debe incluir "servidor" y "token"');
  return cfg;
}

// ---------- Recopilación de datos ----------
function sh(cmd) {
  try { return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 }).toString().trim(); }
  catch { return ''; }
}

function datosSistema() {
  const cpus = os.cpus() || [];
  return {
    so: os.platform() === 'win32' ? 'Windows' : os.platform() === 'darwin' ? 'macOS' : 'Linux',
    so_version: os.release(),
    arquitectura: os.arch(),
    cpu: cpus[0] ? cpus[0].model.trim() : '',
    nucleos: cpus.length,
    ram_gb: Math.round(os.totalmem() / 1073741824 * 10) / 10,
    nombre: os.hostname(),
    usuario: os.userInfo().username,
  };
}

function datosRed() {
  const ifaces = os.networkInterfaces();
  let ip = '', mac = '';
  for (const nombre of Object.keys(ifaces)) {
    for (const i of ifaces[nombre] || []) {
      if (i.family === 'IPv4' && !i.internal) { ip = i.address; mac = i.mac; break; }
    }
    if (ip) break;
  }
  return { ip, mac };
}

function datosHardware() {
  const r = { fabricante: '', modelo: '', num_serie: '', disco_gb: null };
  if (os.platform() === 'win32') {
    const g = sh('wmic computersystem get manufacturer,model /value').replace(/\r/g, '');
    r.fabricante = (g.match(/Manufacturer=(.*)/) || [])[1] || '';
    r.modelo = (g.match(/Model=(.*)/) || [])[1] || '';
    r.num_serie = sh('wmic bios get serialnumber /value').replace(/\r/g, '').match(/SerialNumber=(.*)/)?.[1] || '';
    const d = sh('wmic logicaldisk where "DeviceID=\'C:\'" get Size /value').replace(/\r/g, '');
    const bytes = Number((d.match(/Size=(\d+)/) || [])[1] || 0);
    r.disco_gb = bytes ? Math.round(bytes / 1073741824) : null;
  } else if (os.platform() === 'linux') {
    r.fabricante = sh('cat /sys/class/dmi/id/sys_vendor') || '';
    r.modelo = sh('cat /sys/class/dmi/id/product_name') || '';
    r.num_serie = sh('cat /sys/class/dmi/id/product_serial') || '';
    r.disco_gb = Number(sh('df -BG --output=size / | tail -1').replace(/[^0-9]/g, '')) || null;
  } else {
    r.modelo = sh('sysctl -n hw.model') || '';
  }
  return r;
}

// Software instalado: en Windows consulta el registro (32/64 bits y por usuario)
function softwareInstalado() {
  const out = [];
  if (os.platform() === 'win32') {
    const ps = `$paths=@('HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*');
      Get-ItemProperty $paths -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | ForEach-Object { "$($_.DisplayName)|$($_.DisplayVersion)|$($_.Publisher)|$($_.InstallDate)" } | Sort-Object -Unique`;
    const res = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', timeout: 60000 });
    for (const linea of (res.stdout || '').split(/\r?\n/)) {
      const [nombre, version, fabricante, fecha] = linea.split('|');
      if (nombre) out.push({ nombre: nombre.trim(), version: (version || '0.0.0').trim(), fabricante: (fabricante || '').trim(), instalado_el: fecha || null });
    }
  } else {
    // dpkg / rpm según distribución
    const dpkg = sh('dpkg-query -W -f="${Package}|${Version}|${Maintainer}\\n" 2>/dev/null');
    if (dpkg) {
      for (const l of dpkg.split('\n')) {
        const [nombre, version, fabricante] = l.split('|');
        if (nombre) out.push({ nombre, version: (version || '0').split('-')[0], fabricante: fabricante || '' });
      }
    } else {
      const rpm = sh('rpm -qa --qf "%{NAME}|%{VERSION}|%{VENDOR}\\n" 2>/dev/null');
      for (const l of rpm.split('\n')) {
        const [nombre, version, fabricante] = l.split('|');
        if (nombre) out.push({ nombre, version: version || '0', fabricante: fabricante || '' });
      }
    }
  }
  return out;
}

// ---------- Ejecución de órdenes ----------
function ejecutarOrden(o) {
  // Solo se ejecutan acciones whitelisted, con parámetros saneados.
  const nombre = String(o.software || '').replace(/[^a-zA-Z0-9 ._\-+]/g, '');
  if (os.platform() !== 'win32') return { estado: 'fallida', resultado: 'Solo implementado en Windows (agente Linux: usar gestor de paquetes)' };
  if (o.tipo === 'desinstalar') {
    const ps = `$p = Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*, HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*, HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like '*${nombre}*' } | Select-Object -First 1;
      if ($p -and $p.UninstallString) { $u = $p.UninstallString; if ($u -match '^MsiExec') { Start-Process msiexec.exe -ArgumentList ($u -replace 'MsiExec.exe','' -replace '/I','/X'), '/qn' -Wait } else { Start-Process cmd.exe -ArgumentList '/c', $u, '/S' -Wait } ; 'Desinstalado' } else { 'No encontrado' }`;
    const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 120000 });
    return { estado: r.status === 0 ? 'ejecutada' : 'fallida', resultado: (r.stdout || r.stderr || '').trim().slice(0, 500) };
  }
  if (o.tipo === 'instalar' || o.tipo === 'actualizar') {
    const ps = `winget install --id ${nombre} --version ${String(o.version || '').replace(/[^a-zA-Z0-9 ._\-+]/g, '')} --silent --accept-package-agreements --accept-source-agreements 2>&1`;
    const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 300000 });
    return { estado: r.status === 0 ? 'ejecutada' : 'fallida', resultado: (r.stdout || r.stderr || '').trim().slice(0, 500) };
  }
  return { estado: 'fallida', resultado: 'Tipo de orden desconocido' };
}

// ---------- Ciclo principal ----------
async function pasada(cfg) {
  const payload = {
    uuid: os.hostname(),
    ...datosSistema(),
    ...datosRed(),
    ...datosHardware(),
    grupo: cfg.grupo || null,
    software: softwareInstalado(),
  };
  const res = await fetch(cfg.servidor.replace(/\/$/, '') + '/api/inventory', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-OCS-Token': cfg.token },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Servidor respondió ${res.status}: ${await res.text()}`);
  const data = await res.json();
  console.log(`[${new Date().toISOString()}] Inventario enviado (${payload.software.length} programas). Órdenes pendientes: ${data.ordenes.length}`);

  for (const o of data.ordenes) {
    console.log(`  → Ejecutando ${o.tipo} ${o.software} ${o.version || ''}`);
    const r = ejecutarOrden(o);
    await fetch(cfg.servidor.replace(/\/$/, '') + `/api/orders/${o.id}/result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-OCS-Token': cfg.token },
      body: JSON.stringify(r),
    }).catch(() => {});
    console.log(`    ${r.estado}: ${r.resultado}`);
  }
}

(async () => {
  const cfg = cargarConfig();
  if (!daemon) {
    await pasada(cfg);
    return;
  }
  // Modo residente: primera pasada al arrancar, luego cada intervalo
  const intervalo = (cfg.intervalo_min || 60) * 60000;
  const loop = async () => {
    try { await pasada(cfg); } catch (e) { console.error('Error:', e.message); }
    setTimeout(loop, intervalo);
  };
  loop();
})();
