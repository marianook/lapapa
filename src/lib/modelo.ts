/**
 * Tarjetas y notas armadas a partir de un «modelo»: HTML generado por Astro con
 * marcas ZZ...ZZ que después se completan con los datos de una nota del archivo.
 * Lo usan el worker (notas viejas, en el servidor) y el navegador («Ver más» y
 * el buscador), así todo se ve igual que lo generado por el sitio.
 */
import type { Article } from './types';
import { formatDate, formatDateTime, formatDateTimeShort } from './format';

/** Fechas de marca: se reemplazan por la fecha real de cada nota. */
export const FECHA_NOTA = '2001-01-01T03:00:00.000Z';
export const FECHA_MODELO = '2001-01-02T03:00:00.000Z';

/** Nota del archivo tal como la devuelve la API del worker. */
export interface NotaResumen {
  id: number;
  ruta: string; // "23592/titulo-de-la-nota"
  titulo: string;
  bajada: string;
  seccion: string;
  seccionNombre: string;
  fecha: string; // ISO
  foto: string | null; // URL lista para usar
}

/** Nota que se usa para dibujar el modelo de tarjeta. */
export const ARTICULO_MODELO: Article = {
  slug: 'ZZRRUTAZZ',
  title: 'ZZRTITULOZZ',
  kicker: 'ZZRSECCIONZZ',
  excerpt: 'ZZRBAJADAZZ',
  category: 'zzrseccionzz',
  author: 'redaccion',
  date: FECHA_MODELO,
  image: { src: 'ZZRFOTOZZ', alt: 'ZZRTITULOZZ' },
  body: [],
  tags: [],
  views: 0,
};

/** Escapa texto para HTML (sirve en texto, atributos y dentro del JSON-LD). */
export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/\\/g, '&#92;');

/** Reemplaza todas las apariciones sin interpretar «$» (a diferencia de String.replace). */
export const cambiar = (html: string, marca: string, valor: string) => html.split(marca).join(valor);

/** Cambia los <time> con la fecha de marca por la fecha real (texto y título). */
export function cambiarFecha(html: string, marca: string, fecha: string): string {
  const re = new RegExp(`<time datetime="${marca.replace(/\./g, '\\.')}"([^>]*)>[^<]*</time>`, 'g');
  // Muchas notas viejas tienen solo el día (00:00 en Tucumán): se muestra sin hora
  const sinHora = /T03:00:00(\.000)?Z$/.test(fecha);
  const largo = sinHora ? formatDate(fecha) : formatDateTime(fecha);
  html = html.replace(re, (_m, attrs: string) => {
    const a = attrs.replace(/title="[^"]*"/, `title="${esc(largo)}"`);
    const texto = /data-relative/.test(attrs) || sinHora ? largo : formatDateTimeShort(fecha);
    return `<time datetime="${esc(fecha)}"${a}>${esc(texto)}</time>`;
  });
  return cambiar(html, marca, fecha);
}

/** Completa un modelo de tarjeta con una nota. */
export function completarTarjeta(modelo: string, n: NotaResumen): string {
  // La sección va como volanta: se saca la repetición «· sección» que agrega la tarjeta
  let h = modelo.replace(/<span class="kicker-sub"[^>]*>[^<]*ZZRSECCIONZZ[^<]*<\/span>/g, '');
  if (!n.foto) h = h.replace(/<img[^>]*ZZRFOTOZZ[^>]*>/g, '');
  h = cambiar(h, 'ZZRFOTOZZ', esc(n.foto ?? ''));
  h = cambiar(h, 'ZZRRUTAZZ', n.ruta);
  h = cambiar(h, 'ZZRTITULOZZ', esc(n.titulo));
  h = cambiar(h, 'ZZRBAJADAZZ', esc(n.bajada ?? ''));
  h = cambiar(h, 'ZZRSECCIONZZ', esc(n.seccionNombre));
  h = cambiar(h, 'zzrseccionzz', n.seccion);
  return cambiarFecha(h, FECHA_MODELO, n.fecha);
}
