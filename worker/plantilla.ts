/**
 * Arma la página de una nota del archivo a partir de /archivo/plantilla (la
 * genera Astro con el mismo diseño que el resto de las notas) y sus marcas ZZ...ZZ.
 */
import { FECHA_NOTA, cambiar, cambiarFecha, completarTarjeta, esc, type NotaResumen } from '../src/lib/modelo';
import { readingTime } from '../src/lib/format';

export interface NotaCompleta extends NotaResumen {
  cuerpo: string; // HTML ya limpio (lo limpia el importador)
  temas: string[];
}

let plantilla: string | null = null;

async function leerPlantilla(env: { ASSETS: { fetch(r: Request): Promise<Response> } }, origen: string) {
  if (!plantilla) {
    const res = await env.ASSETS.fetch(new Request(`${origen}/archivo/plantilla`));
    if (!res.ok) throw new Error(`No se pudo leer la plantilla (${res.status})`);
    plantilla = await res.text();
  }
  return plantilla;
}

/** Devuelve lo que hay entre <!--marca--> y <!--/marca-->, y el HTML sin esa parte. */
function bloque(html: string, marca: string): { dentro: string; antes: string; despues: string } {
  const a = html.indexOf(`<!--${marca}-->`);
  const b = html.indexOf(`<!--/${marca}-->`);
  if (a < 0 || b < 0) return { dentro: '', antes: html, despues: '' };
  return { antes: html.slice(0, a), dentro: html.slice(a + marca.length + 7, b), despues: html.slice(b + marca.length + 8) };
}

export async function renderNota(
  env: { ASSETS: { fetch(r: Request): Promise<Response> } },
  origen: string,
  n: NotaCompleta,
  relacionadas: NotaResumen[],
): Promise<string> {
  let h = await leerPlantilla(env, origen);

  // Foto principal (si la nota no tiene, se saca)
  const f = bloque(h, 'foto');
  h = f.antes + (n.foto ? cambiar(f.dentro, 'ZZFOTOZZ', esc(n.foto)) : '') + f.despues;
  // Foto para compartir (WhatsApp, Facebook, X) y para Google: la de la nota, o el logo si no tiene
  const fotoCompartir = esc(new URL(n.foto ?? '/brand/lapapa-compartir.png', 'https://www.lapapa.com.ar').href
    .replace('https://lapapa-noticias.lapapa-noticias.workers.dev/', 'https://www.lapapa.com.ar/')
    .replace('https://lapapa-panel.lapapa-noticias.workers.dev/', 'https://panel.lapapa.com.ar/'));
  h = cambiar(h, 'https://www.lapapa.com.ar/ZZFOTOZZ', fotoCompartir);
  h = cambiar(h, 'ZZFOTOZZ', fotoCompartir);

  // Temas: se repite el modelo de cada tema y lleva al buscador
  const t = bloque(h, 'temas');
  let temas = '';
  if (n.temas.length) {
    const li = /<li[^>]*><a href="\/tema\/zztemazz"[^>]*>ZZTEMAZZ<\/a><\/li>/.exec(t.dentro)?.[0] ?? '';
    const items = n.temas.map((tema) =>
      cambiar(cambiar(li, '/tema/zztemazz', `/buscar?q=${encodeURIComponent(tema)}`), 'ZZTEMAZZ', esc(tema)),
    ).join('');
    temas = li ? t.dentro.replace(li, () => items) : '';
  }
  h = t.antes + temas + t.despues;
  h = cambiar(h, 'ZZTEMAZZ', esc(n.temas.join(', ')));

  // «Te puede interesar»
  const r = bloque(h, 'relacionada');
  h = r.antes + relacionadas.map((x) => completarTarjeta(r.dentro, x)).join('') + r.despues;

  // Cuerpo
  h = cambiar(h, '<!--cuerpo-->', n.cuerpo);

  // Enlaces para compartir: el título va codificado para URL
  h = h.replace(/href="[^"]*ZZTITULOZZ[^"]*"/g, (m) => cambiar(m, 'ZZTITULOZZ', encodeURIComponent(n.titulo)));

  h = cambiarFecha(h, FECHA_NOTA, n.fecha);
  h = cambiar(h, '/archivo/plantilla', `/nota/${n.ruta}`);
  h = cambiar(h, 'ZZRUTAZZ', n.ruta);
  h = cambiar(h, 'ZZTITULOZZ', esc(n.titulo));
  h = cambiar(h, 'ZZBAJADAZZ', esc(n.bajada));
  h = cambiar(h, 'ZZSECCIONZZ', esc(n.seccionNombre));
  h = cambiar(h, 'zzseccionzz', n.seccion);
  h = cambiar(h, `<a href="/seccion/${n.seccion}"`, `<a href="/seccion/${n.seccion}" aria-current="page"`);
  h = cambiar(h, 'ZZMINUTOSZZ', String(readingTime([n.bajada, n.cuerpo])));
  return h;
}
