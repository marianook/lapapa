#!/usr/bin/env node
/**
 * Archivo de notas: copia las notas publicadas en lapapa.com.ar (Netfan) a la
 * base de datos D1 «lapapa-archivo» y sus fotos al almacenamiento R2
 * «lapapa-archivo» de Cloudflare. El sitio nuevo las muestra desde ahí
 * (ver worker/). Importación autorizada por el cliente.
 *
 * Va de la nota más vieja a la más nueva, de a una, con pausas para no cargar
 * el sitio actual, y guarda por dónde va: cada vez que se corre sigue desde ahí.
 * Al final de cada corrida revisa las últimas notas por si se publicó alguna.
 *
 * Uso:
 *   node scripts/archivo.mjs                    # sigue la copia (hasta 50 minutos)
 *   node scripts/archivo.mjs --minutos 10       # corrida más corta
 *   node scripts/archivo.mjs --desde 23000 --hasta 23050   # volver a copiar un tramo
 *   node scripts/archivo.mjs --repasar 1-995    # volver a intentar las fotos de notas ya copiadas
 *   node scripts/archivo.mjs --local carpeta    # prueba: guarda en una base SQLite y una carpeta
 *
 * Las fotos que no se pudieron copiar quedan en la lista «fotos_faltantes» y una
 * marca invisible en la nota. Al final de cada corrida se recuperan de a poco
 * (del sitio original o del Archivo de Internet) y se ponen en su lugar.
 *
 * Para Cloudflare necesita estas variables (en GitHub van como «secrets»):
 *   CLOUDFLARE_API_TOKEN   permiso de edición de D1 y de R2
 *   CLOUDFLARE_ACCOUNT_ID
 * El ID de la base D1 «lapapa-archivo» se lee de wrangler.jsonc.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { BASE, UA, get, parseNota, strip } from './importar-netfan.mjs';
import { seccionDeNota } from '../src/lib/secciones.mjs';

const args = process.argv.slice(2);
const opcion = (nombre, porDefecto) => {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 ? args[i + 1] : porDefecto;
};
const MINUTOS = Number(opcion('minutos', 50));
const LOCAL = opcion('local', null);
const PAUSA_NOTA = 700; // ms entre notas
const PAUSA_FOTO = 150; // ms entre fotos
const POR_LOTE = 20; // notas que se guardan juntas en la base
const REVISAR_ULTIMAS = 150; // números recientes que se vuelven a mirar en cada corrida
const MAX_INTENTOS = 6; // veces que se intenta recuperar una foto antes de darla por perdida
const PAUSA_ARCHIVO_INTERNET = 5000; // ms entre pedidos a web.archive.org (limita los pedidos por minuto)
const MINUTOS_FOTOS = 10; // minutos de cada corrida reservados para recuperar fotos
const BUCKET = process.env.ARCHIVO_BUCKET || 'lapapa-archivo';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fin = Date.now() + MINUTOS * 60_000;
// La copia de notas deja libres los últimos minutos para recuperar fotos faltantes
const quedaTiempo = () => Date.now() < fin - Math.min(MINUTOS_FOTOS, MINUTOS / 3) * 60_000;

// ---------- base de datos ----------

export const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS notas (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL,
    titulo TEXT NOT NULL,
    bajada TEXT,
    seccion TEXT NOT NULL,
    seccion_original TEXT,
    fecha TEXT NOT NULL,
    foto TEXT,
    cuerpo TEXT NOT NULL,
    etiquetas TEXT,
    texto TEXT,
    importada TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS notas_fecha ON notas (fecha DESC)`,
  `CREATE INDEX IF NOT EXISTS notas_seccion_fecha ON notas (seccion, fecha DESC)`,
  `CREATE VIRTUAL TABLE IF NOT EXISTS notas_fts USING fts5(titulo, bajada, texto, content='notas', content_rowid='id', tokenize='unicode61 remove_diacritics 2')`,
  `CREATE TRIGGER IF NOT EXISTS notas_ai AFTER INSERT ON notas BEGIN
    INSERT INTO notas_fts (rowid, titulo, bajada, texto) VALUES (new.id, new.titulo, new.bajada, new.texto);
  END`,
  `CREATE TRIGGER IF NOT EXISTS notas_ad AFTER DELETE ON notas BEGIN
    INSERT INTO notas_fts (notas_fts, rowid, titulo, bajada, texto) VALUES ('delete', old.id, old.titulo, old.bajada, old.texto);
  END`,
  `CREATE TRIGGER IF NOT EXISTS notas_au AFTER UPDATE ON notas BEGIN
    INSERT INTO notas_fts (notas_fts, rowid, titulo, bajada, texto) VALUES ('delete', old.id, old.titulo, old.bajada, old.texto);
    INSERT INTO notas_fts (rowid, titulo, bajada, texto) VALUES (new.id, new.titulo, new.bajada, new.texto);
  END`,
  `CREATE TABLE IF NOT EXISTS fotos (clave TEXT PRIMARY KEY, original TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS progreso (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)`,
  // Notas con alguna foto que no se pudo copiar: se vuelven a intentar en las corridas siguientes
  `CREATE TABLE IF NOT EXISTS pendientes (id INTEGER PRIMARY KEY, intentos INTEGER NOT NULL DEFAULT 0, error TEXT)`,
  // Fotos que no se pudieron copiar: se recuperan aparte, despacio (ver recuperarFotos)
  `CREATE TABLE IF NOT EXISTS fotos_faltantes (
    url TEXT NOT NULL,
    nota_id INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'pendiente',
    intentos INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    PRIMARY KEY (url, nota_id, tipo)
  )`,
  `CREATE INDEX IF NOT EXISTS fotos_faltantes_estado ON fotos_faltantes (estado, intentos)`,
];

/** Valor como literal de SQLite (para mandar varias sentencias juntas). */
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

/** ID de la base: de la variable ARCHIVO_DB_ID o, si no está, de wrangler.jsonc. */
async function idDeLaBase() {
  if (process.env.ARCHIVO_DB_ID) return process.env.ARCHIVO_DB_ID;
  const { readFile } = await import('node:fs/promises');
  const conf = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8').catch(() => '');
  const id = /"database_name":\s*"lapapa-archivo",\s*"database_id":\s*"([0-9a-f-]{36})"/.exec(conf)?.[1];
  return id ?? '';
}

async function destinoCloudflare() {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: cuenta } = process.env;
  const db = await idDeLaBase();
  if (!token || !cuenta || !db) {
    console.error('Faltan CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID o el ID de la base (wrangler.jsonc).');
    process.exit(1);
  }
  const api = `https://api.cloudflare.com/client/v4/accounts/${cuenta}`;
  async function pedir(url, init, intentos = 4) {
    for (let i = 1; ; i++) {
      try {
        const res = await fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, ...init.headers } });
        if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!data.success) throw Object.assign(new Error(JSON.stringify(data.errors)), { definitivo: true });
        return data;
      } catch (e) {
        if (e.definitivo || i >= intentos) throw e;
        await sleep(3000 * i);
      }
    }
  }
  return {
    async consulta(sql, params = []) {
      const data = await pedir(`${api}/d1/database/${db}/query`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sql, params }),
      });
      return data.result.at(-1)?.results ?? [];
    },
    async subirFoto(clave, bytes, tipo) {
      await pedir(`${api}/r2/buckets/${BUCKET}/objects/${encodeURIComponent(clave)}`, {
        method: 'PUT',
        headers: { 'content-type': tipo },
        body: bytes,
      });
    },
  };
}

async function destinoLocal(carpeta) {
  const { DatabaseSync } = await import('node:sqlite');
  await mkdir(carpeta, { recursive: true });
  const db = new DatabaseSync(join(carpeta, 'archivo.sqlite'));
  return {
    async consulta(sql, params = []) {
      if (params.length || /^\s*SELECT/i.test(sql)) return db.prepare(sql).all(...params);
      db.exec(sql);
      return [];
    },
    async subirFoto(clave, bytes) {
      const ruta = join(carpeta, clave);
      await mkdir(dirname(ruta), { recursive: true });
      await writeFile(ruta, bytes);
    },
  };
}

// ---------- fotos ----------

/**
 * Clave en R2 para una foto: «fotos/01-2026/resize_123.png» si es de lapapa.com.ar,
 * «fotos/ext/sitio.com/ruta.jpg» si es de otro sitio (muchas ya no existen, como Télam).
 */
function claveFoto(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    const ruta = decodeURIComponent(u.pathname).replace(/^\/+/, '').replace(/[^\w./-]+/g, '_');
    if (!ruta) return null;
    if (/(^|\.)lapapa\.com\.ar$/i.test(u.hostname)) return `fotos/${ruta}`;
    return `fotos/ext/${u.hostname.toLowerCase()}/${ruta}${u.search ? '_' + u.search.slice(1).replace(/[^\w-]+/g, '_').slice(0, 40) : ''}`;
  } catch {
    return null;
  }
}

function tipoPorContenido(b) {
  const hex = (n) => [...b.slice(0, n)].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (hex(3) === 'ffd8ff') return 'image/jpeg';
  if (hex(4) === '89504e47') return 'image/png';
  if (hex(4) === '47494638') return 'image/gif';
  if (hex(4) === '52494646' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/** Baja una imagen. Devuelve { bytes, tipo } o { error, definitivo } (definitivo: no tiene sentido reintentar). */
async function bajar(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) return { error: `HTTP ${res.status}`, definitivo: [400, 401, 403, 404, 410].includes(res.status) };
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Algunas fotos vienen con extensión rara (.peg) y sin tipo de imagen: se mira el contenido
    const tipo = /^image\//.test(res.headers.get('content-type') ?? '') ? res.headers.get('content-type') : tipoPorContenido(bytes);
    if (!tipo) return { error: 'no es una imagen', definitivo: true };
    return { bytes, tipo };
  } catch (e) {
    // Dominio que ya no existe (como telam.com.ar): no tiene sentido reintentar
    return { error: e.cause?.code ?? e.message, definitivo: e.cause?.code === 'ENOTFOUND' };
  }
}

/** Marca invisible en el cuerpo de una nota donde va una foto que todavía no se pudo copiar. */
const marcaFoto = (url) => `<!--foto-pendiente:${encodeURIComponent(url).replace(/-/g, '%2D')}-->`;

/**
 * Copia una foto a R2 directo desde su sitio. Devuelve la clave en R2, o null
 * si no se pudo (la foto queda en la lista de faltantes y se recupera aparte,
 * ver recuperarFotos).
 */
async function copiarFoto(destino, copiadas, url, avisos, faltantes, tipo) {
  const clave = claveFoto(url);
  if (!clave) return null;
  if (copiadas.has(clave)) return clave;
  await sleep(PAUSA_FOTO);
  const r = await bajar(url);
  if (r.bytes) {
    try {
      await destino.subirFoto(clave, r.bytes, r.tipo);
      copiadas.set(clave, url);
      return clave;
    } catch (e) {
      r.error = `no se pudo guardar en R2 (${e.message})`;
    }
  }
  avisos.push(`foto ${url}: ${r.error}`);
  faltantes.push({ url, tipo });
  return null;
}

// ---------- una nota ----------

async function prepararNota(destino, copiadas, id, avisos) {
  const html = await get(`${BASE}/nota/${id}/x`);
  const n = html && parseNota(id, html);
  if (!n) return null;
  const faltantes = []; // fotos de esta nota que no se pudieron copiar
  // Algunas direcciones vienen escapadas dos veces («&amp;amp;»)
  const limpiar = (u) => { let x = u; for (let i = 0; i < 3; i++) x = x.replace(/&amp;/g, '&'); return x; };

  const foto = n.image?.src ? await copiarFoto(destino, copiadas, limpiar(n.image.src), avisos, faltantes, 'principal') : null;

  // Fotos del cuerpo: las que no se pudieron copiar dejan una marca invisible
  // en su lugar, para ponerlas cuando se recuperen
  let cuerpo = n.body.join('\n');
  for (const [tag, src] of cuerpo.matchAll(/<img src="([^"]+)"[^>]*>/g)) {
    const url = limpiar(src);
    const clave = await copiarFoto(destino, copiadas, url, avisos, faltantes, 'cuerpo');
    cuerpo = cuerpo.split(tag).join(clave ? tag.replace(`src="${src}"`, `src="/archivo/${clave}"`) : claveFoto(url) ? marcaFoto(url) : '');
  }
  cuerpo = cuerpo.replace(/<p>\s*<\/p>/g, '');
  // Enlaces a otras notas del diario: quedan dentro del sitio nuevo
  cuerpo = cuerpo.replace(/href="https?:\/\/(?:www\.)?lapapa\.com\.ar(\/nota\/\d+\/[^"]*)"/gi, 'href="$1"');

  return {
    id,
    slug: n.url.split('/').pop(),
    titulo: n.title,
    bajada: n.excerpt,
    seccion: seccionDeNota(n),
    seccion_original: n.category,
    fecha: new Date(n.date).toISOString(),
    foto,
    cuerpo,
    etiquetas: n.tags.join(', '),
    texto: strip(cuerpo).slice(0, 20000),
    faltantes,
  };
}

const COLS = ['id', 'slug', 'titulo', 'bajada', 'seccion', 'seccion_original', 'fecha', 'foto', 'cuerpo', 'etiquetas', 'texto'];

async function guardar(destino, notas, copiadas, nuevasFotos) {
  if (!notas.length && !nuevasFotos.length) return;
  const ahora = new Date().toISOString();
  const sql = [
    ...notas.map((n) =>
      `INSERT INTO notas (${COLS.join(', ')}, importada) VALUES (${COLS.map((c) => lit(n[c])).join(', ')}, ${lit(ahora)})
       ON CONFLICT (id) DO UPDATE SET ${COLS.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ')}, importada = excluded.importada;`),
    ...nuevasFotos.map((c) => `INSERT OR IGNORE INTO fotos (clave, original) VALUES (${lit(c)}, ${lit(copiadas.get(c))});`),
    ...notas.flatMap((n) => n.faltantes.map((f) =>
      `INSERT OR IGNORE INTO fotos_faltantes (url, nota_id, tipo) VALUES (${lit(f.url)}, ${n.id}, ${lit(f.tipo)});`)),
    // La nota ya se volvió a procesar con el sistema de fotos faltantes
    ...notas.map((n) => `DELETE FROM pendientes WHERE id = ${n.id};`),
  ].join('\n');
  await destino.consulta(sql);
}

// ---------- fotos faltantes ----------

/**
 * Recupera fotos que no se pudieron copiar: primero se vuelve a probar el sitio
 * original (pudo haber sido un corte) y si no, la copia pública del Archivo de
 * Internet (web.archive.org), que guarda fotos de sitios que ya no existen,
 * como Télam. Va despacio (el Archivo de Internet limita los pedidos) y, si
 * pide esperar, se sigue en la próxima corrida.
 */
async function recuperarFotos(destino, copiadas, hastaCuando) {
  const lista = await destino.consulta(
    `SELECT url, nota_id, tipo, intentos FROM fotos_faltantes WHERE estado = 'pendiente' ORDER BY intentos, nota_id LIMIT 400`,
  );
  let recuperadas = 0, perdidas = 0, probadas = 0;
  for (const f of lista) {
    if (Date.now() > hastaCuando) break;
    probadas++;
    const clave = claveFoto(f.url);
    let r = copiadas.has(clave) ? { yaEsta: true } : await bajar(f.url);
    let origen = f.url;
    let pausa = false;
    if (!r.bytes && !r.yaEsta) {
      await sleep(PAUSA_ARCHIVO_INTERNET);
      const w = await bajar(`https://web.archive.org/web/2024id_/${f.url}`);
      if (w.error === 'HTTP 429') pausa = true;
      if (w.bytes) { r = w; origen = `web.archive.org: ${f.url}`; }
      else r = { error: `${r.error} / Archivo de Internet: ${w.error}`, definitivo: r.definitivo && w.definitivo };
    }
    try {
      if (r.bytes) {
        await destino.subirFoto(clave, r.bytes, r.tipo);
        copiadas.set(clave, origen);
      }
      if (r.bytes || r.yaEsta) {
        const img = `<img src="/archivo/${clave}" alt="" loading="lazy" />`;
        await destino.consulta([
          `INSERT OR IGNORE INTO fotos (clave, original) VALUES (${lit(clave)}, ${lit(origen)});`,
          f.tipo === 'principal'
            ? `UPDATE notas SET foto = ${lit(clave)} WHERE id = ${f.nota_id} AND foto IS NULL;`
            : `UPDATE notas SET cuerpo = replace(cuerpo, ${lit(marcaFoto(f.url))}, ${lit(img)}) WHERE id = ${f.nota_id};`,
          `UPDATE fotos_faltantes SET estado = 'recuperada', error = NULL WHERE url = ${lit(f.url)} AND nota_id = ${f.nota_id} AND tipo = ${lit(f.tipo)};`,
        ].join('\n'));
        recuperadas++;
      } else {
        // Sin copia en ningún lado después de varios intentos: se da por perdida
        const perdida = r.definitivo || f.intentos + 1 >= MAX_INTENTOS;
        if (perdida) perdidas++;
        await destino.consulta(`UPDATE fotos_faltantes SET intentos = intentos + 1, error = ${lit(String(r.error).slice(0, 300))}${perdida ? ", estado = 'perdida'" : ''}
          WHERE url = ${lit(f.url)} AND nota_id = ${f.nota_id} AND tipo = ${lit(f.tipo)};`);
      }
    } catch (e) {
      console.log(`  No se pudo guardar la foto recuperada ${f.url}: ${e.message}`);
    }
    if (pausa) {
      console.log('  El Archivo de Internet pidió esperar: se sigue en la próxima corrida.');
      break;
    }
  }
  return { probadas, recuperadas, perdidas };
}

// ---------- programa ----------

async function ultimoId() {
  const html = await get(`${BASE}/`);
  return Math.max(...[...html.matchAll(/\/nota\/(\d+)\//g)].map((m) => Number(m[1])));
}

async function main() {
  const destino = LOCAL ? await destinoLocal(LOCAL) : await destinoCloudflare();
  for (const s of ESQUEMA) await destino.consulta(s);

  const copiadas = new Map((await destino.consulta('SELECT clave, original FROM fotos')).map((f) => [f.clave, f.original]));
  const progreso = Number((await destino.consulta(`SELECT valor FROM progreso WHERE clave = 'ultimo_id'`))[0]?.valor ?? 0);
  const ultimo = await ultimoId();
  const desde = Number(opcion('desde', progreso + 1));
  const hasta = Math.min(Number(opcion('hasta', ultimo)), ultimo);
  const tramoFijo = args.includes('--desde') || args.includes('--hasta');
  console.log(`Última nota en lapapa.com.ar: ${ultimo}. Copiado hasta: ${progreso}. Esta corrida: ${desde} → ${hasta} (máx. ${MINUTOS} min).`);

  const avisos = [];
  let lote = [], fotosAntes = new Set(copiadas.keys()), guardadas = 0, vacias = 0, hecho = desde - 1;

  async function cerrarLote(marcar) {
    const nuevasFotos = [...copiadas.keys()].filter((c) => !fotosAntes.has(c));
    await guardar(destino, lote, copiadas, nuevasFotos);
    guardadas += lote.length;
    lote = [];
    fotosAntes = new Set(copiadas.keys());
    if (marcar && !tramoFijo) {
      await destino.consulta(`INSERT INTO progreso (clave, valor) VALUES ('ultimo_id', ${lit(String(hecho))})
        ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`);
    }
  }

  async function procesar(id) {
    await sleep(PAUSA_NOTA);
    try {
      const n = await prepararNota(destino, copiadas, id, avisos);
      if (n) {
        lote.push(n);
        if (lote.length % 5 === 0 || guardadas < 5) process.stdout.write(`  ${id} ${n.fecha.slice(0, 10)} ${n.seccion.padEnd(13)} ${n.titulo.slice(0, 60)}\n`);
      } else vacias++;
      return true;
    } catch (e) {
      avisos.push(`nota ${id}: ${e.message}`);
      return false;
    }
  }

  // Marcar un tramo ya copiado para repasarlo (por ejemplo, para recuperar fotos)
  const repasar = /^(\d+)-(\d+)$/.exec(opcion('repasar', '') ?? '');
  if (repasar) {
    await destino.consulta(`INSERT INTO pendientes (id, intentos, error) SELECT id, 0, 'repaso' FROM notas WHERE id BETWEEN ${Number(repasar[1])} AND ${Number(repasar[2])}
      ON CONFLICT (id) DO UPDATE SET intentos = 0`);
    console.log(`Notas ${repasar[1]} a ${repasar[2]} marcadas para repasar sus fotos.`);
  }

  // 1) Primero, las notas marcadas para volver a procesar (sus fotos faltantes pasan a la lista aparte)
  if (!tramoFijo) {
    const pend = await destino.consulta(`SELECT id FROM pendientes ORDER BY id LIMIT 1500`);
    if (pend.length) console.log(`Volviendo a procesar ${pend.length} notas anteriores.`);
    for (const { id } of pend) {
      if (!quedaTiempo()) break;
      await procesar(id);
      if (lote.length >= POR_LOTE) await cerrarLote(false);
    }
    await cerrarLote(false);
  }

  // 2) La copia principal, de la más vieja a la más nueva
  for (let id = desde; id <= hasta && quedaTiempo(); id++) {
    if (!(await procesar(id))) break; // si lapapa.com.ar no responde, se sigue en la próxima corrida
    hecho = id;
    if (lote.length >= POR_LOTE) await cerrarLote(true);
  }
  await cerrarLote(true);

  // 3) Las últimas notas: se publican con números que a veces quedaron libres
  if (!tramoFijo && hecho >= ultimo && quedaTiempo()) {
    const ids = (await destino.consulta(`SELECT id FROM notas WHERE id > ${ultimo - REVISAR_ULTIMAS}`)).map((r) => r.id);
    const tengo = new Set(ids);
    for (let id = ultimo - REVISAR_ULTIMAS + 1; id <= ultimo && quedaTiempo(); id++) {
      if (!tengo.has(id)) await procesar(id);
    }
    await cerrarLote(false);
  }

  // 4) Fotos faltantes, despacio, con el tiempo que queda
  const fotos = await recuperarFotos(destino, copiadas, fin);

  const total = (await destino.consulta('SELECT COUNT(*) AS n FROM notas'))[0]?.n;
  const estados = Object.fromEntries((await destino.consulta('SELECT estado, COUNT(*) AS n FROM fotos_faltantes GROUP BY estado')).map((r) => [r.estado, r.n]));
  console.log(`\nListo: ${guardadas} notas guardadas en esta corrida, ${vacias} números sin nota, ${copiadas.size} fotos copiadas en total.`);
  console.log(`Fotos faltantes: ${fotos.recuperadas} recuperadas en esta corrida (de ${fotos.probadas} probadas).`);
  console.log(`  En total: ${estados.recuperada ?? 0} recuperadas, ${estados.pendiente ?? 0} por intentar, ${estados.perdida ?? 0} sin copia en ningún lado.`);
  console.log(`Archivo: ${total} notas. Copiado hasta la nota ${hecho} de ${ultimo}${hecho >= ultimo ? ' (completo)' : ''}.`);
  if (avisos.length) console.log(`Avisos (${avisos.length}):\n  ${avisos.slice(0, 30).join('\n  ')}`);
}

main().catch((e) => {
  console.error('Error en el archivo:', e.message);
  process.exit(1);
});
