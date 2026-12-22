/**
 * Recuperación de fotos faltantes del archivo (las que no se pudieron copiar al
 * importar: sitios caídos, fotos borradas, sitios que ya no existen como Télam).
 * Corre sola cada minuto (cron del worker) y prueba unas pocas fotos por vez:
 * primero el sitio original y después la copia del Archivo de Internet. Si el
 * Archivo de Internet pide esperar, se frena media hora.
 */
import { bajar, claveFoto, enArchivoDeInternet, marcaFoto } from '../src/lib/fotos-archivo.mjs';

interface Stmt { bind(...v: unknown[]): Stmt; all<T>(): Promise<{ results: T[] }>; first<T>(): Promise<T | null>; run(): Promise<unknown> }
export interface EnvFotos {
  ARCHIVO: { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<unknown> };
  FOTOS: { put(key: string, value: Uint8Array, opts: { httpMetadata: { contentType: string } }): Promise<unknown> };
}

const POR_VEZ = 3;
const PAUSA = 5000; // ms entre pedidos al Archivo de Internet
const MAX_INTENTOS = 10;
const ESPERA_MIN = 30;
/** Entre intento e intento se espera cada vez más: 30 min, 1 h, 2 h... hasta 1 día. */
const esperaTrasFallo = (intentos: number) => Math.min(24 * 60, 30 * 2 ** intentos) * 60_000;

/**
 * Una sola vez: agrega la columna «proximo» (cuándo volver a probar) y le da otra
 * oportunidad a las fotos que se dieron por perdidas solo por acumular intentos
 * seguidos (por ejemplo, durante una caída del Archivo de Internet).
 */
async function prepararTabla(db: EnvFotos['ARCHIVO']) {
  const hecho = await db.prepare(`SELECT valor FROM progreso WHERE clave = 'fotos_faltantes_v2'`).first();
  if (hecho) return;
  try { await db.prepare('ALTER TABLE fotos_faltantes ADD COLUMN proximo INTEGER NOT NULL DEFAULT 0').run(); } catch { /* ya existe */ }
  await db.prepare(`UPDATE fotos_faltantes SET estado = 'pendiente', intentos = 0, proximo = 0 WHERE estado = 'perdida' AND intentos >= 6`).run();
  await db.prepare(`INSERT INTO progreso (clave, valor) VALUES ('fotos_faltantes_v2', '1') ON CONFLICT (clave) DO NOTHING`).run();
}

interface Faltante { url: string; nota_id: number; tipo: string; intentos: number }

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function recuperarFotos(env: EnvFotos): Promise<void> {
  const db = env.ARCHIVO;
  await prepararTabla(db);
  const espera = await db.prepare(`SELECT valor FROM progreso WHERE clave = 'archivo_internet_espera'`).first<{ valor: string }>();
  const pausado = espera && Date.now() < Number(espera.valor);

  const { results } = await db.prepare(
    `SELECT url, nota_id, tipo, intentos FROM fotos_faltantes WHERE estado = 'pendiente' AND proximo <= ? ORDER BY intentos, nota_id LIMIT ?`,
  ).bind(Date.now(), POR_VEZ).all<Faltante>();

  for (const f of results) {
    const clave = claveFoto(f.url);
    if (!clave) continue;
    const donde = (sql: string) => db.prepare(sql).bind(f.url, f.nota_id, f.tipo);
    const filtro = 'WHERE url = ? AND nota_id = ? AND tipo = ?';

    const ya = await db.prepare('SELECT 1 AS si FROM fotos WHERE clave = ?').bind(clave).first();
    let r: { bytes?: Uint8Array; tipo?: string; error?: string; definitivo?: boolean } = ya ? {} : await bajar(f.url);
    let origen = f.url;
    if (!ya && !r.bytes) {
      if (pausado) continue; // el sitio original no la tiene y el Archivo de Internet pidió esperar
      await dormir(PAUSA);
      const w = await bajar(enArchivoDeInternet(f.url));
      if (w.error === 'HTTP 429') {
        await db.prepare(`INSERT INTO progreso (clave, valor) VALUES ('archivo_internet_espera', ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`)
          .bind(String(Date.now() + ESPERA_MIN * 60_000)).run();
        return;
      }
      if (w.bytes) { r = w; origen = `web.archive.org: ${f.url}`; }
      else r = { error: `${r.error} / Archivo de Internet: ${w.error}`, definitivo: r.definitivo && w.definitivo };
    }

    if (ya || r.bytes) {
      if (r.bytes) await env.FOTOS.put(clave, r.bytes, { httpMetadata: { contentType: r.tipo! } });
      const img = `<img src="/archivo/${clave}" alt="" loading="lazy" />`;
      await db.batch([
        db.prepare('INSERT OR IGNORE INTO fotos (clave, original) VALUES (?, ?)').bind(clave, origen),
        f.tipo === 'principal'
          ? db.prepare('UPDATE notas SET foto = ? WHERE id = ? AND foto IS NULL').bind(clave, f.nota_id)
          : db.prepare('UPDATE notas SET cuerpo = replace(cuerpo, ?, ?) WHERE id = ?').bind(marcaFoto(f.url), img, f.nota_id),
        donde(`UPDATE fotos_faltantes SET estado = 'recuperada', error = NULL ${filtro}`),
      ]);
    } else {
      const perdida = r.definitivo || f.intentos + 1 >= MAX_INTENTOS;
      await db.prepare(`UPDATE fotos_faltantes SET intentos = intentos + 1, proximo = ?, error = ?${perdida ? ", estado = 'perdida'" : ''} ${filtro}`)
        .bind(Date.now() + esperaTrasFallo(f.intentos), String(r.error).slice(0, 300), f.url, f.nota_id, f.tipo).run();
    }
  }
}
