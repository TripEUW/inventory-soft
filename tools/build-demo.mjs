// Genera demo.html: una copia autocontenida de la consola (JS + CSS inline) con
// los datos precargados en memoria, sin servidor. Uso: node tools/build-demo.mjs
import fs from 'fs';
import path from 'path';

const root = path.resolve(process.cwd());
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const jsFile = html.match(/src="\/assets\/([^"]+\.js)"/)[1];
const cssFile = html.match(/href="\/assets\/([^"]+\.css)"/)[1];
let js = fs.readFileSync(path.join(root, 'public/assets', jsFile), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/assets', cssFile), 'utf8');

// --- Datos de demostración -------------------------------------------------
const MAQUINAS = [
  { id: 1, nombre: 'PC-ADM-01', so: 'Windows 11 Pro', so_version: '10.0.22631', arquitectura: 'x64', fabricante: 'Dell', modelo: 'OptiPlex 7010', num_serie: 'DLL-7010-0001', cpu: 'Intel Core i5-13500', nucleos: 14, ram_gb: 16, disco_gb: 512, ip: '10.20.0.11', mac: '00:1A:2B:3C:4D:01', usuario: 'm.garcia', grupo: 'Administración' },
  { id: 2, nombre: 'PC-ADM-02', so: 'Windows 11 Pro', so_version: '10.0.22631', arquitectura: 'x64', fabricante: 'Dell', modelo: 'OptiPlex 7010', num_serie: 'DLL-7010-0002', cpu: 'Intel Core i5-13500', nucleos: 14, ram_gb: 16, disco_gb: 512, ip: '10.20.0.12', mac: '00:1A:2B:3C:4D:02', usuario: 'l.perez', grupo: 'Administración' },
  { id: 3, nombre: 'PC-ADM-03', so: 'Windows 10 Pro', so_version: '10.0.19045', arquitectura: 'x64', fabricante: 'HP', modelo: 'ProDesk 600 G6', num_serie: 'HP-600-0003', cpu: 'Intel Core i5-10500', nucleos: 12, ram_gb: 8, disco_gb: 256, ip: '10.20.0.13', mac: '00:1A:2B:3C:4D:03', usuario: 'a.ruiz', grupo: 'Administración' },
  { id: 4, nombre: 'PC-AUL-01', so: 'Windows 11 Pro', so_version: '10.0.22631', arquitectura: 'x64', fabricante: 'Lenovo', modelo: 'ThinkCentre M70q', num_serie: 'LNV-70Q-0004', cpu: 'Intel Core i3-12100', nucleos: 8, ram_gb: 8, disco_gb: 256, ip: '10.20.1.21', mac: '00:1A:2B:3C:4D:04', usuario: 'aula1', grupo: 'Aula Informática' },
  { id: 5, nombre: 'PC-AUL-02', so: 'Windows 11 Pro', so_version: '10.0.22631', arquitectura: 'x64', fabricante: 'Lenovo', modelo: 'ThinkCentre M70q', num_serie: 'LNV-70Q-0005', cpu: 'Intel Core i3-12100', nucleos: 8, ram_gb: 8, disco_gb: 256, ip: '10.20.1.22', mac: '00:1A:2B:3C:4D:05', usuario: 'aula2', grupo: 'Aula Informática' },
  { id: 6, nombre: 'PC-AUL-03', so: 'Windows 11 Pro', so_version: '10.0.22631', arquitectura: 'x64', fabricante: 'Lenovo', modelo: 'ThinkCentre M70q', num_serie: 'LNV-70Q-0006', cpu: 'Intel Core i3-12100', nucleos: 8, ram_gb: 8, disco_gb: 256, ip: '10.20.1.23', mac: '00:1A:2B:3C:4D:06', usuario: 'aula3', grupo: 'Aula Informática' },
  { id: 7, nombre: 'SRV-FILE01', so: 'Windows Server 2022', so_version: '10.0.20348', arquitectura: 'x64', fabricante: 'HPE', modelo: 'ProLiant DL380 Gen10', num_serie: 'HPE-380-0007', cpu: 'Intel Xeon Silver 4214', nucleos: 24, ram_gb: 64, disco_gb: 2048, ip: '10.20.0.5', mac: '00:1A:2B:3C:4D:07', usuario: 'Administrador', grupo: 'Servidores' },
  { id: 8, nombre: 'PC-CON-01', so: 'Windows 11 Pro', so_version: '10.0.22631', arquitectura: 'x64', fabricante: 'Dell', modelo: 'Latitude 5540', num_serie: 'DLL-5540-0008', cpu: 'Intel Core i7-1355U', nucleos: 10, ram_gb: 16, disco_gb: 512, ip: '10.20.2.31', mac: '00:1A:2B:3C:4D:08', usuario: 'c.diaz', grupo: 'Contabilidad' },
];
const ahora = new Date().toISOString().slice(0, 19).replace('T', ' ');
for (const m of MAQUINAS) { m.ultima_conexion = ahora; m.primera_conexion = '2025-11-04 09:12:00'; }

const SW = [
  { nombre: '7-Zip', version: '24.08', fabricante: 'Igor Pavlov' },
  { nombre: 'Adobe Acrobat Reader DC', version: '23.006.20320', fabricante: 'Adobe' },
  { nombre: 'Adobe Acrobat Reader DC', version: '24.002.20991', fabricante: 'Adobe' },
  { nombre: 'Autofirmas', version: '3.1', fabricante: 'FNMT' },
  { nombre: 'Chrome', version: '120.0.6099', fabricante: 'Google' },
  { nombre: 'Chrome', version: '128.0.6613', fabricante: 'Google' },
  { nombre: 'Firefox', version: '127.0.2', fabricante: 'Mozilla' },
  { nombre: 'Firefox', version: '129.0', fabricante: 'Mozilla' },
  { nombre: 'Microsoft 365 Apps', version: '16.0.17126', fabricante: 'Microsoft' },
  { nombre: 'Microsoft Edge', version: '128.0.2739', fabricante: 'Microsoft' },
  { nombre: 'Office 2024', version: '2024', fabricante: 'Microsoft' },
  { nombre: 'uTorrent', version: '3.6', fabricante: 'BitTorrent' },
  { nombre: 'Vortal', version: '2.4.0', fabricante: 'Vortal' },
  { nombre: 'WinRAR', version: '7.01', fabricante: 'RARLAB' },
  { nombre: 'Zoom', version: '6.1.2', fabricante: 'Zoom' },
];
const swId = new Map(SW.map((s, i) => [s.nombre + '|' + s.version, i + 1]));

// Software instalado por equipo: [nombre, version]
const INSTALADOS = {
  1: [['7-Zip', '24.08'], ['Chrome', '128.0.6613'], ['Firefox', '129.0'], ['Office 2024', '2024'], ['Autofirmas', '3.1'], ['Vortal', '2.4.0'], ['Adobe Acrobat Reader DC', '24.002.20991'], ['uTorrent', '3.6']],
  2: [['7-Zip', '24.08'], ['Chrome', '128.0.6613'], ['Firefox', '129.0'], ['Office 2024', '2024'], ['Autofirmas', '3.1'], ['Vortal', '2.4.0'], ['Adobe Acrobat Reader DC', '23.006.20320'], ['WinRAR', '7.01']],
  3: [['7-Zip', '24.08'], ['Chrome', '120.0.6099'], ['Firefox', '127.0.2'], ['Office 2024', '2024'], ['Autofirmas', '3.1'], ['uTorrent', '3.6']],
  4: [['7-Zip', '24.08'], ['Chrome', '128.0.6613'], ['Firefox', '129.0'], ['Microsoft Edge', '128.0.2739'], ['Zoom', '6.1.2']],
  5: [['7-Zip', '24.08'], ['Chrome', '128.0.6613'], ['Firefox', '129.0'], ['Microsoft Edge', '128.0.2739'], ['Zoom', '6.1.2']],
  6: [['7-Zip', '24.08'], ['Chrome', '120.0.6099'], ['Firefox', '129.0'], ['Microsoft Edge', '128.0.2739'], ['uTorrent', '3.6']],
  7: [['7-Zip', '24.08'], ['Microsoft Edge', '128.0.2739'], ['Microsoft 365 Apps', '16.0.17126'], ['WinRAR', '7.01']],
  8: [['7-Zip', '24.08'], ['Chrome', '128.0.6613'], ['Firefox', '129.0'], ['Office 2024', '2024'], ['Vortal', '2.4.0'], ['Adobe Acrobat Reader DC', '23.006.20320'], ['Zoom', '6.1.2']],
};

const CVES = [
  { id: 'CVE-2024-34102', descripcion: 'Desbordamiento de memoria en Adobe Acrobat Reader DC que permite ejecución de código al abrir un PDF malicioso.', severidad: 'Crítica', cvss: 9.8, url: 'https://nvd.nist.gov/vuln/detail/CVE-2024-34102', software: 'Adobe Acrobat Reader DC', version: '23.006.20320' },
  { id: 'CVE-2024-7971', descripcion: 'Confusión de tipos en V8 de Chrome; explotada activamente en ataques dirigidos.', severidad: 'Alta', cvss: 8.8, url: 'https://nvd.nist.gov/vuln/detail/CVE-2024-7971', software: 'Chrome', version: '120.0.6099' },
  { id: 'CVE-2024-3596', descripcion: 'Ataque de respuesta RADIUS/CHAP (BlastRADIUS) en el cliente de red; permite acceso no autorizado.', severidad: 'Alta', cvss: 7.5, url: 'https://nvd.nist.gov/vuln/detail/CVE-2024-3596', software: 'Firefox', version: '127.0.2' },
  { id: 'CVE-2024-47611', descripcion: 'Vulnerabilidad en 7-Zip 24.08 al extraer archivos RAR manipulados; permite escribir fuera del directorio.', severidad: 'Media', cvss: 6.5, url: 'https://nvd.nist.gov/vuln/detail/CVE-2024-47611', software: '7-Zip', version: '24.08' },
];

const GRUPOS = [
  { id: 1, nombre: 'Administración', descripcion: 'Equipos de los servicios administrativos' },
  { id: 2, nombre: 'Aula Informática', descripcion: 'Equipos de aulas de formación' },
  { id: 3, nombre: 'Contabilidad', descripcion: 'Departamento de contabilidad' },
  { id: 4, nombre: 'Servidores', descripcion: 'Servidores Windows' },
];
const GRUPO_SW = {
  1: [['Office 2024', '2024'], ['Autofirmas', '3.1'], ['Vortal', '2.4.0']],
  2: [['Microsoft Edge', '128.0.2739'], ['Zoom', '6.1.2']],
  3: [['Office 2024', '2024'], ['Vortal', '2.4.0'], ['Adobe Acrobat Reader DC', '23.006.20320']],
  4: [['Microsoft 365 Apps', '16.0.17126']],
};
const BASE = [['7-Zip', '24.08']];

const REGLAS = [
  { id: 1, tipo: 'bloqueo', software: 'uTorrent', version: null, accion: 'desinstalar', activa: 1, nota: 'Software P2P no permitido' },
  { id: 2, tipo: 'version_valida', software: 'Chrome', version: '128.0.6613', accion: 'actualizar', activa: 1, nota: 'Versión oficial promocionada' },
  { id: 3, tipo: 'version_valida', software: 'Firefox', version: '129.0', accion: 'actualizar', activa: 1, nota: 'Versión oficial promocionada' },
];

const ORDENES = [
  { id: 1, maquina: 'PC-ADM-01', tipo: 'desinstalar', software: 'uTorrent', version: '3.6', motivo: 'Regla de bloqueo: uTorrent no está permitido', estado: 'pendiente', creada: '2025-12-28 10:05:00' },
  { id: 2, maquina: 'PC-ADM-03', tipo: 'actualizar', software: 'Chrome', version: '128.0.6613', motivo: 'Versión oficial promocionada: Chrome 128.0.6613', estado: 'pendiente', creada: '2025-12-28 10:06:00' },
  { id: 3, maquina: 'PC-AUL-03', tipo: 'desinstalar', software: 'uTorrent', version: '3.6', motivo: 'Regla de bloqueo: uTorrent no está permitido', estado: 'ejecutada', creada: '2025-12-27 09:14:00', ejecutada: '2025-12-27 09:20:00' },
  { id: 4, maquina: 'PC-ADM-02', tipo: 'actualizar', software: 'Adobe Acrobat Reader DC', version: '24.002.20991', motivo: 'Mitigación CVE-2024-34102: actualización a 24.002.20991', estado: 'pendiente', creada: '2025-12-28 11:30:00' },
  { id: 5, maquina: 'PC-CON-01', tipo: 'instalar', software: 'Office 2024', version: '2024', motivo: 'Software del grupo Contabilidad', estado: 'fallida', creada: '2025-12-26 18:00:00', ejecutada: '2025-12-26 18:02:00' },
];

const USUARIOS = [
  { id: 1, usuario: 'admin', nombre: 'Administrador', email: 'admin@empresa.local', rol: 'admin', activo: 1, origen: 'local', ultimo_acceso: ahora },
  { id: 2, usuario: 'j.martin', nombre: 'Javier Martín', email: 'j.martin@empresa.local', rol: 'admin', activo: 1, origen: 'local', ultimo_acceso: '2025-12-28 17:41:00' },
  { id: 3, usuario: 'soporte', nombre: 'Soporte Informático', email: 'soporte@empresa.local', rol: 'lectura', activo: 1, origen: 'ad', ultimo_acceso: '2025-12-28 09:02:00' },
];

const EVENTOS = [
  { id: 1, fecha: '2025-12-28 11:30:00', tipo: 'cve', texto: 'Mitigación actualizar del CVE-2024-34102 aplicada a 3 equipos' },
  { id: 2, fecha: '2025-12-28 10:06:00', tipo: 'version', texto: 'Versión 128.0.6613 promocionada como oficial para Chrome; 2 equipos a actualizar' },
  { id: 3, fecha: '2025-12-28 10:05:00', tipo: 'regla', texto: 'Regla bloqueo para uTorrent creada' },
  { id: 4, fecha: '2025-12-27 09:20:00', tipo: 'equipo', texto: 'Nuevo equipo registrado: PC-CON-01' },
  { id: 5, fecha: '2025-12-26 18:00:00', tipo: 'cve', texto: 'Sincronización de CVEs: 4 registros actualizados' },
];

// --- Servidor simulado en el navegador -------------------------------------
const DEMO = `
(function(){
  const DB = ${JSON.stringify({ MAQUINAS, SW, INSTALADOS, CVES, GRUPOS, GRUPO_SW, BASE, REGLAS, ORDENES, USUARIOS, EVENTOS })};
  const swKey = (n,v)=>n+'|'+v;
  const swIdOf = (n,v)=>{ const s=DB.SW.find(x=>x.nombre===n&&x.version===v); return s? s.id : null; };
  const instaladosDe = (m)=> (DB.INSTALADOS[m.id]||[]).map(([n,v])=>({ nombre:n, version:v, fabricante:(DB.SW.find(s=>s.nombre===n&&s.version===v)||{}).fabricante||'' }));
  const versionOficial = (n)=> (DB.REGLAS.find(r=>r.tipo==='version_valida'&&r.software===n&&r.activa)||{}).version||null;
  const cvesDe = (n,v)=> DB.CVES.filter(c=>c.software===n&&c.version===v).length;

  function softwareRows(q=''){
    const qq=q.toLowerCase();
    return DB.SW.filter(s=>!qq||s.nombre.toLowerCase().includes(qq)).map(s=>{
      const equipos = DB.MAQUINAS.filter(m=>(DB.INSTALADOS[m.id]||[]).some(([n,v])=>n===s.nombre&&v===s.version)).length;
      return { id:s.id, nombre:s.nombre, version:s.version, fabricante:s.fabricante, equipos, cves:cvesDe(s.nombre,s.version), version_oficial:versionOficial(s.nombre) };
    });
  }
  function maquinasRows(q=''){
    const qq=q.toLowerCase();
    return DB.MAQUINAS.filter(m=>!qq||[m.nombre,m.ip,m.so,m.grupo,m.usuario].join(' ').toLowerCase().includes(qq))
      .map(m=>({ ...m, num_software:(DB.INSTALADOS[m.id]||[]).length }));
  }
  function gruposData(){
    return { grupos: DB.GRUPOS.map(g=>({ ...g, software:(DB.GRUPO_SW[g.id]||[]).map(([n,v])=>({ id:swIdOf(n,v), nombre:n, version:v })), equipos:DB.MAQUINAS.filter(m=>m.grupo===g.nombre).length })),
      base: DB.BASE.map(([n,v])=>({ id:swIdOf(n,v), nombre:n, version:v })) };
  }
  function cvesData(){
    return DB.CVES.map(c=>{
      const sws = DB.SW.filter(s=>s.nombre===c.software && (!c.version || s.version===c.version)).map(s=>({ nombre:s.nombre, version:s.version, equipos:DB.MAQUINAS.filter(m=>(DB.INSTALADOS[m.id]||[]).some(([n,v])=>n===s.nombre&&v===s.version)).length }));
      return { ...c, software_afectado: sws, equipos_afectados: sws.reduce((a,b)=>a+b.equipos,0) };
    });
  }
  function resumen(){
    return { equipos:DB.MAQUINAS.length, software:new Set(DB.SW.map(s=>s.nombre)).size, grupos:DB.GRUPOS.length,
      reglas:DB.REGLAS.filter(r=>r.activa).length, ordenes_pendientes:DB.ORDENES.filter(o=>o.estado==='pendiente').length,
      cves:DB.CVES.length, usuarios:DB.USUARIOS.length, eventos:DB.EVENTOS.slice().sort((a,b)=>b.id-a.id) };
  }
  const config = { idioma:'es', modo_acceso:'local', ad_url:'', ad_base_dn:'', ad_dominio:'', ad_group:'', ad_bind_user:'', ad_bind_password:'', ssl_activo:'0', ssl_cert:'', ssl_key:'', ssl_port:'443', token_cliente:'ocs_demo_00000000000000000000000000000000' };

  const ok = (data)=>Promise.resolve({ ok:true, status:200, json:()=>Promise.resolve(data) });
  function jsonResponse(obj, status=200){ return { ok:status<400, status, json:()=>Promise.resolve(obj) }; }

  const realFetch = window.fetch.bind(window);
  window.fetch = function(url, opts={}){
    const u = String(url);
    const method = (opts.method||'GET').toUpperCase();
    const body = opts.body ? JSON.parse(opts.body) : {};
    if (u === '/api/login') return ok({ token:'demo', usuario: body.usuario||'admin', nombre:'Administrador', rol:'admin' });
    if (u === '/api/logout') return ok({ ok:true });
    if (u === '/api/me') return ok({ usuario:'admin', nombre:'Administrador', rol:'admin', email:'admin@empresa.local' });
    if (u.startsWith('/api/admin/resumen')) return ok(resumen());
    if (u.startsWith('/api/admin/maquinas/') && method==='GET'){
      const id = +u.split('/').pop(); const m = DB.MAQUINAS.find(x=>x.id===id);
      if (!m) return jsonResponse({ error:'Equipo no encontrado' }, 404);
      return ok({ ...m, software:instaladosDe(m), ordenes:DB.ORDENES.filter(o=>o.maquina===m.nombre) });
    }
    if (u.startsWith('/api/admin/maquinas/') && method==='PUT'){
      const id = +u.split('/').pop(); const m = DB.MAQUINAS.find(x=>x.id===id); if (m) m.grupo = body.grupo;
      return ok({ ok:true });
    }
    if (u.startsWith('/api/admin/maquinas')){ const q=new URL(u,'http://x').searchParams.get('q')||''; return ok(maquinasRows(q)); }
    if (u.startsWith('/api/admin/software/') && u.endsWith('/promocionar') && method==='POST'){
      const id = +u.split('/')[4]; const s = DB.SW.find(x=>x.id===id);
      const n = DB.REGLA_OVERRIDE = null;
      let r = DB.REGLAS.find(x=>x.tipo==='version_valida'&&x.software===s.nombre);
      if (r) r.version = s.version; else DB.REGLAS.push({ id:DB.REGLAS.length+1, tipo:'version_valida', software:s.nombre, version:s.version, accion:'actualizar', activa:1, nota:'Versión promocionada' });
      let n2 = 0;
      for (const m of DB.MAQUINAS){
        const inst = DB.INSTALADOS[m.id]||[];
        if (inst.some(([n,v])=>n===s.nombre&&v!==s.version)){
          DB.ORDENES.unshift({ id:DB.ORDENES.length+1, maquina:m.nombre, tipo:'actualizar', software:s.nombre, version:s.version, motivo:'Versión oficial promocionada: '+s.nombre+' '+s.version, estado:'pendiente', creada:'ahora' });
          n2++;
        }
      }
      DB.EVENTOS.unshift({ id:DB.EVENTOS.length+1, fecha:'ahora', tipo:'version', texto:'Versión '+s.version+' promocionada como oficial para '+s.nombre+'; '+n2+' equipos a actualizar' });
      return ok({ ok:true, equipos:n2, nombre:s.nombre, version:s.version });
    }
    if (u.startsWith('/api/admin/software')){ const q=new URL(u,'http://x').searchParams.get('q')||''; return ok(softwareRows(q)); }
    if (u.startsWith('/api/admin/grupos')){ return ok(gruposData()); }
    if (u.startsWith('/api/admin/base')){ return ok({ ok:true }); }
    if (u.startsWith('/api/admin/reglas')){
      if (method==='GET') return ok(DB.REGLAS);
      if (method==='PATCH'){ const id=+u.split('/').pop(); const r=DB.REGLAS.find(x=>x.id===id); if(r) r.activa=body.activa; return ok({ ok:true }); }
      if (method==='DELETE'){ const id=+u.split('/').pop(); DB.REGLAS = DB.REGLAS.filter(x=>x.id!==id); return ok({ ok:true }); }
      if (method==='POST'){ DB.REGLAS.push({ id:DB.REGLAS.length+1, tipo:body.tipo, software:body.software, version:body.version||null, accion:body.accion||'desinstalar', activa:1, nota:'' }); return ok({ ok:true }); }
    }
    if (u.startsWith('/api/admin/cves/sincronizar')) return ok({ ok:true, total:DB.CVES.length, errores:[] });
    if (u.startsWith('/api/admin/cves/') && u.endsWith('/mitigar')){ return ok({ ok:true, afectados:3 }); }
    if (u.startsWith('/api/admin/cves')) return ok(cvesData());
    if (u.startsWith('/api/admin/ordenes')) return ok(DB.ORDENES);
    if (u.startsWith('/api/admin/usuarios')){
      if (method==='GET') return ok(DB.USUARIOS);
      if (method==='POST'){ DB.USUARIOS.push({ id:DB.USUARIOS.length+1, usuario:body.usuario, nombre:body.nombre||body.usuario, email:body.email||null, rol:body.rol||'admin', activo:1, origen:'local', ultimo_acceso:null }); return ok({ ok:true }); }
      if (method==='PUT'){ const id=+u.split('/').pop(); const us=DB.USUARIOS.find(x=>x.id===id); if (us){ if(body.nombre!==undefined) us.nombre=body.nombre; if(body.email!==undefined) us.email=body.email; if(body.rol!==undefined) us.rol=body.rol; if(body.activo!==undefined) us.activo=body.activo?1:0; } return ok({ ok:true }); }
      if (method==='DELETE'){ const id=+u.split('/').pop(); DB.USUARIOS = DB.USUARIOS.filter(x=>x.id!==id); return ok({ ok:true }); }
    }
    if (u.startsWith('/api/admin/config')){
      if (method==='PUT'){ Object.assign(config, body); return ok({ ok:true }); }
      return ok({ ...config });
    }
    if (u.startsWith('/api/admin/eventos')) return ok(DB.EVENTOS);
    return jsonResponse({ error:'No encontrado' }, 404);
  };
  // La sesión se toma desde localStorage al cargar; si no hay token, se entra como demo.
  if (!localStorage.getItem('ocsw_token')) localStorage.setItem('ocsw_token', 'demo');
  window.__DEMO = true;
})();
`;

// El build usa import.meta / módulos; para el fichero único basta con el bundle IIFE.
let demo = html
  .replace(/<script type="module" crossorigin src="\/assets\/[^"]+\.js"><\/script>/, '')
  .replace(/<link rel="stylesheet" crossorigin href="\/assets\/[^"]+\.css">/, `<style>${css}</style>`)
  .replace('</body>', () => `<script>${DEMO}</script>\n<script>${js.replace(/<\/script>/g, '<\\/script>')}</script>\n</body>`);
fs.writeFileSync(path.join(root, 'demo.html'), demo);
console.log('demo.html generado:', (demo.length / 1024).toFixed(0), 'KB');
