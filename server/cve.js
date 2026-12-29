// Integración con la API de Microsoft Security Response Center (MSRC) y NVD.
const { q, one, run, log } = require('./db');

const MSRC_API = 'https://api.msrc.microsoft.com/sug/v2.0/en-US/vulnerability';
const NVD_API = 'https://services.nvd.nist.gov/rest/json/cves/2.0';

async function obtenerCvesMicrosoft(consulta) {
  const url = `${MSRC_API}?product=${encodeURIComponent(consulta)}&$top=50`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`MSRC respondió ${res.status}`);
  const data = await res.json();
  const items = Array.isArray(data.value) ? data.value : [];
  return items.map(v => ({
    id: v.cveNumber || v.id,
    descripcion: v.title || v.description || '',
    severidad: v.severity || 'Desconocida',
    cvss: v.cvssScore || v.baseScore || null,
    publicado: v.releaseDate || v.published || null,
    modificado: v.revisionDate || null,
    software: consulta,
    version: (v.affectedProducts || v.products || []).map(p => p.product || p).slice(0, 1).join(', '),
    url: `https://msrc.microsoft.com/update-guide/vulnerability/${v.cveNumber || v.id}`,
  })).filter(c => c.id);
}

async function obtenerCvesNvd(consulta) {
  const url = `${NVD_API}?keywordSearch=${encodeURIComponent(consulta)}&resultsPerPage=20`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`NVD respondió ${res.status}`);
  const data = await res.json();
  return (data.vulnerabilities || []).map(v => {
    const c = v.cve;
    const m = (c.metrics && (c.metrics.cvssMetricV31 || c.metrics.cvssMetricV30 || c.metrics.cvssMetricV2 || [])[0]) || {};
    const d = m.cvssData || {};
    const sev = d.baseSeverity || (d.baseScore >= 9 ? 'Crítica' : d.baseScore >= 7 ? 'Alta' : d.baseScore >= 4 ? 'Media' : 'Baja');
    return {
      id: c.id,
      descripcion: (c.descriptions || []).find(x => x.lang === 'en')?.value || '',
      severidad: sev,
      cvss: d.baseScore || null,
      publicado: c.published || null,
      modificado: c.lastModified || null,
      software: consulta,
      version: null,
      url: `https://nvd.nist.gov/vuln/detail/${c.id}`,
    };
  });
}

async function sincronizarCves(softwareFiltro) {
  const filas = softwareFiltro
    ? await q('SELECT DISTINCT nombre FROM software WHERE lower(nombre) LIKE ?', ['%' + softwareFiltro.toLowerCase() + '%'])
    : await q('SELECT DISTINCT nombre FROM software');
  let total = 0;
  const errores = [];
  for (const { nombre } of filas) {
    let cves = [];
    try { cves = await obtenerCvesMicrosoft(nombre); } catch (e) { errores.push(`MSRC ${nombre}: ${e.message}`); }
    if (!cves.length) { try { cves = await obtenerCvesNvd(nombre); } catch (e) { errores.push(`NVD ${nombre}: ${e.message}`); } }
    const swIds = await q('SELECT id FROM software WHERE lower(nombre)=lower(?)', [nombre]);
    for (const c of cves) {
      await run(`INSERT INTO cve (id, descripcion, severidad, cvss, publicado, modificado, software, version, url, actualizado)
        VALUES (?,?,?,?,?,?,?,?,?,NOW())
        ON DUPLICATE KEY UPDATE descripcion=VALUES(descripcion), severidad=VALUES(severidad), cvss=VALUES(cvss),
          publicado=VALUES(publicado), modificado=VALUES(modificado), url=VALUES(url), actualizado=NOW()`,
        [c.id, c.descripcion || '', c.severidad || null, c.cvss || null, c.publicado || null, c.modificado || null, c.software || null, c.version || null, c.url || null]);
      for (const s of swIds) await run('INSERT IGNORE INTO cve_software (cve_id, software_id) VALUES (?,?)', [c.id, s.id]);
      total++;
    }
  }
  await log('cve', `Sincronización de CVEs: ${total} registros actualizados${errores.length ? ' (' + errores.length + ' avisos)' : ''}`);
  return { total, errores, fuentes: ['MSRC Microsoft', 'NVD'] };
}

module.exports = { sincronizarCves, obtenerCvesMicrosoft, obtenerCvesNvd };
