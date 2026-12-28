import type { Block } from 'payload'
import type { HTMLConverter } from '@payloadcms/richtext-lexical/html'

/**
 * Contenido que se puede insertar dentro del texto de una nota
 * (botón "+" o escribiendo "/" en el editor): videos, posteos de redes,
 * mapas y cajas destacadas. Cada uno se guarda como un bloque y se
 * convierte a HTML para el sitio.
 */

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const limpiar = (s: unknown) => String(s ?? '').trim()

function parseUrl(s: string): URL | null {
  try {
    const u = new URL(s.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null
  } catch {
    return null
  }
}

const host = (u: URL) => u.hostname.replace(/^(www|m|mobile)\./, '')

/* ---------- Reconocer cada enlace ---------- */

export function youtubeId(s: string): string | null {
  const u = parseUrl(s)
  if (!u) return null
  const h = host(u)
  let id: string | null = null
  if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0]
  else if (h === 'youtube.com' || h === 'youtube-nocookie.com' || h === 'music.youtube.com') {
    id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/)?.[1] || null
  }
  return id && /^[\w-]{6,20}$/.test(id) ? id : null
}

function youtubeInicio(s: string): number {
  const t = parseUrl(s)?.searchParams.get('t') || parseUrl(s)?.searchParams.get('start')
  if (!t) return 0
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/)
  return m ? (Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : 0
}

export function esPosteoX(s: string) {
  const u = parseUrl(s)
  return !!u && ['x.com', 'twitter.com'].includes(host(u)) && /^\/[\w]+\/status\/\d+/.test(u.pathname)
}

export function instagramPermalink(s: string): string | null {
  const u = parseUrl(s)
  if (!u || host(u) !== 'instagram.com') return null
  const m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/)
  return m ? `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/` : null
}

export function tiktokId(s: string): string | null {
  const u = parseUrl(s)
  if (!u || host(u) !== 'tiktok.com') return null
  return u.pathname.match(/\/video\/(\d+)/)?.[1] ?? null
}

export function esFacebook(s: string) {
  const u = parseUrl(s)
  return !!u && ['facebook.com', 'fb.watch'].includes(host(u))
}

export function spotifyEmbed(s: string): { src: string; alto: number } | null {
  const u = parseUrl(s)
  if (!u || host(u) !== 'open.spotify.com') return null
  const m = u.pathname.match(/^\/(?:intl-[\w-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([\w]+)/)
  if (!m) return null
  return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, alto: m[1] === 'track' || m[1] === 'episode' ? 152 : 352 }
}

/** Acepta un enlace de Google Maps, el código "Insertar mapa" o una dirección escrita. */
export function mapaSrc(s: string): string | null {
  const t = limpiar(s)
  if (!t) return null
  const enIframe = t.match(/src=["']([^"']+)["']/)?.[1]
  const u = parseUrl(enIframe ?? t)
  if (u) {
    if (!/(^|\.)google\.[a-z.]+$/.test(u.hostname) && host(u) !== 'maps.app.goo.gl' && host(u) !== 'goo.gl') return null
    if (u.pathname.startsWith('/maps/embed')) return u.toString()
    const lugar = u.pathname.match(/\/maps\/place\/([^/]+)/)?.[1]
    const coords = u.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
    const q = u.searchParams.get('q') || u.searchParams.get('query')
    const busqueda = q || (lugar && decodeURIComponent(lugar.replace(/\+/g, ' '))) || (coords && `${coords[1]},${coords[2]}`)
    return busqueda ? `https://www.google.com/maps?q=${encodeURIComponent(busqueda)}&output=embed` : null
  }
  return `https://www.google.com/maps?q=${encodeURIComponent(t)}&output=embed`
}

/**
 * Contenido interactivo de otro sitio (gráficos, mapas interactivos, encuestas...).
 * Acepta el enlace o el código "insertar" (<iframe ...>): del código se toman la
 * dirección y, si las trae, las medidas. Solo direcciones https.
 */
export function interactivo(s: string): { src: string; ancho?: number; alto?: number } | null {
  const t = limpiar(s)
  const codigo = /<iframe/i.test(t)
  const src = codigo ? t.match(/\ssrc=["']([^"']+)["']/i)?.[1] : t
  const u = src ? parseUrl(src.replace(/&amp;/g, '&')) : null
  if (!u || u.protocol !== 'https:') return null
  const medida = (n: string) => {
    const v = codigo ? Number(t.match(new RegExp(`\\s${n}=["']?(\\d+)`, 'i'))?.[1]) : NaN
    return v > 0 ? v : undefined
  }
  return { src: u.toString(), ancho: medida('width'), alto: medida('height') }
}

/* ---------- Validaciones con mensajes claros ---------- */

const validar = (prueba: (s: string) => unknown, mensaje: string) => (v: unknown) =>
  !limpiar(v) ? 'Pegá el enlace.' : prueba(limpiar(v)) ? true : mensaje

const campoEnlace = (descripcion: string, validate: (v: unknown) => true | string) => ({
  name: 'url',
  type: 'text' as const,
  label: 'Enlace',
  required: true,
  admin: { description: descripcion, placeholder: 'https://…' },
  validate,
})

const campoPie = { name: 'pie', type: 'text' as const, label: 'Texto debajo (opcional)' }

/* ---------- Bloques ---------- */

export const BLOQUES_INSERTAR: Block[] = [
  // El editor muestra el primer elemento al final del menú: por eso la caja va primera acá
  {
    slug: 'destacado',
    labels: { singular: 'Caja destacada', plural: 'Cajas destacadas' },
    fields: [
      { name: 'titulo', type: 'text', label: 'Título (opcional)', admin: { placeholder: 'Por ejemplo: Cómo anotarse' } },
      { name: 'texto', type: 'textarea', label: 'Texto', required: true },
    ],
  },
  {
    slug: 'youtube',
    labels: { singular: 'Video de YouTube', plural: 'Videos de YouTube' },
    fields: [
      campoEnlace('Copiá el enlace del video (botón "Compartir" en YouTube). Sirven también los Shorts y los vivos.',
        validar(youtubeId, 'Ese enlace no es de un video de YouTube.')),
      campoPie,
    ],
  },
  {
    slug: 'x',
    labels: { singular: 'Posteo de X (Twitter)', plural: 'Posteos de X' },
    fields: [
      campoEnlace('Enlace del posteo, por ejemplo https://x.com/usuario/status/123…',
        validar(esPosteoX, 'Ese enlace no es de un posteo de X: tiene que tener "/status/".')),
    ],
  },
  {
    slug: 'instagram',
    labels: { singular: 'Posteo de Instagram', plural: 'Posteos de Instagram' },
    fields: [
      campoEnlace('Enlace de la publicación o del reel ("…" → "Copiar enlace").',
        validar(instagramPermalink, 'Ese enlace no es de una publicación de Instagram.')),
    ],
  },
  {
    slug: 'facebook',
    labels: { singular: 'Posteo de Facebook', plural: 'Posteos de Facebook' },
    fields: [
      campoEnlace('Enlace de la publicación o del video. Tiene que ser público.',
        validar(esFacebook, 'Ese enlace no es de Facebook.')),
    ],
  },
  {
    slug: 'tiktok',
    labels: { singular: 'Video de TikTok', plural: 'Videos de TikTok' },
    fields: [
      campoEnlace('Enlace del video, por ejemplo https://www.tiktok.com/@usuario/video/123…',
        validar(tiktokId, 'Ese enlace no es de un video de TikTok: tiene que tener "/video/".')),
    ],
  },
  {
    slug: 'spotify',
    labels: { singular: 'Spotify', plural: 'Spotify' },
    fields: [
      campoEnlace('Enlace de un tema, álbum, lista, podcast o episodio.',
        validar(spotifyEmbed, 'Ese enlace no es de Spotify.')),
    ],
  },
  {
    slug: 'mapa',
    labels: { singular: 'Mapa de Google', plural: 'Mapas' },
    fields: [
      {
        name: 'url',
        type: 'text',
        label: 'Dirección o enlace',
        required: true,
        admin: { description: 'Escribí una dirección ("Plaza Independencia, San Miguel de Tucumán") o pegá un enlace de Google Maps.' },
        validate: validar(mapaSrc, 'No reconozco ese enlace. Probá escribiendo la dirección.'),
      },
      campoPie,
    ],
  },
  {
    slug: 'interactivo',
    labels: { singular: 'Contenido interactivo', plural: 'Contenidos interactivos' },
    fields: [
      {
        name: 'url',
        type: 'textarea',
        label: 'Enlace o código para insertar',
        required: true,
        admin: {
          description:
            'Para gráficos, mapas interactivos, encuestas y otros contenidos de otro sitio. Pegá el enlace o el código «Insertar» (<iframe…>) que da el sitio. Tiene que empezar con https.',
        },
        validate: validar(interactivo, 'No reconozco ese enlace. Tiene que empezar con https://, o ser un código <iframe>.'),
      },
      {
        type: 'row',
        fields: [
          {
            name: 'ancho',
            type: 'number',
            label: 'Ancho original (opcional)',
            min: 200,
            admin: {
              width: '50%',
              description: 'Dejalo vacío: la mayoría se adapta solo al celular. Completalo solo si en el celular se ve cortado de costado (ej.: 765) y se va a achicar entero.',
            },
          },
          {
            name: 'alto',
            type: 'number',
            label: 'Alto',
            min: 100,
            defaultValue: 600,
            admin: { width: '50%', description: 'En píxeles. Muchos contenidos lo ajustan solos; si se ve cortado abajo, subilo.' },
          },
        ],
      },
      campoPie,
    ],
  },
]

/* ---------- Conversión a HTML ---------- */

const pie = (t: unknown) => (limpiar(t) ? `<figcaption>${esc(t)}</figcaption>` : '')

const marco = (src: string, titulo: string, extra = '') =>
  `<iframe src="${esc(src)}" title="${esc(titulo)}" loading="lazy" ${extra} allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`

type Conv = HTMLConverter<{ fields: Record<string, any> }>

export const CONVERSORES_INSERTAR: Record<string, Conv> = {
  youtube: ({ node }) => {
    const id = youtubeId(node.fields.url ?? '')
    if (!id) return ''
    const t = youtubeInicio(node.fields.url)
    return `<figure class="insert insert--video">${marco(`https://www.youtube-nocookie.com/embed/${id}${t ? `?start=${t}` : ''}`, 'Video de YouTube', 'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"')}${pie(node.fields.pie)}</figure>`
  },
  x: ({ node }) => {
    const url = limpiar(node.fields.url).replace('://x.com/', '://twitter.com/').replace('://www.x.com/', '://twitter.com/')
    if (!esPosteoX(url)) return ''
    return `<figure class="insert insert--social"><blockquote class="twitter-tweet" data-lang="es" data-dnt="true"><a href="${esc(url)}">Ver el posteo en X</a></blockquote><script async src="https://platform.twitter.com/widgets.js"></script></figure>`
  },
  instagram: ({ node }) => {
    const url = instagramPermalink(node.fields.url ?? '')
    if (!url) return ''
    return `<figure class="insert insert--social"><blockquote class="instagram-media" data-instgrm-permalink="${esc(url)}" data-instgrm-version="14"><a href="${esc(url)}">Ver esta publicación en Instagram</a></blockquote><script async src="https://www.instagram.com/embed.js"></script></figure>`
  },
  facebook: ({ node }) => {
    const url = limpiar(node.fields.url)
    if (!esFacebook(url)) return ''
    const video = /\/(videos|reel|watch)\b|fb\.watch/.test(url)
    const src = `https://www.facebook.com/plugins/${video ? 'video' : 'post'}.php?href=${encodeURIComponent(url)}&show_text=true&width=500`
    return `<figure class="insert insert--social insert--facebook${video ? ' insert--video' : ''}">${marco(src, 'Publicación de Facebook', 'allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"')}</figure>`
  },
  tiktok: ({ node }) => {
    const id = tiktokId(node.fields.url ?? '')
    if (!id) return ''
    const url = limpiar(node.fields.url).split('?')[0]
    return `<figure class="insert insert--social"><blockquote class="tiktok-embed" cite="${esc(url)}" data-video-id="${id}"><section><a href="${esc(url)}">Ver el video en TikTok</a></section></blockquote><script async src="https://www.tiktok.com/embed.js"></script></figure>`
  },
  spotify: ({ node }) => {
    const e = spotifyEmbed(node.fields.url ?? '')
    if (!e) return ''
    return `<figure class="insert insert--spotify">${marco(e.src, 'Reproductor de Spotify', `height="${e.alto}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"`)}</figure>`
  },
  mapa: ({ node }) => {
    const src = mapaSrc(node.fields.url ?? '')
    if (!src) return ''
    return `<figure class="insert insert--mapa">${marco(src, 'Mapa')}${pie(node.fields.pie)}</figure>`
  },
  interactivo: ({ node }) => {
    const e = interactivo(node.fields.url ?? '')
    if (!e) return ''
    const ancho = Number(node.fields.ancho) || e.ancho
    const alto = Number(node.fields.alto) || e.alto || 600
    // Sin permiso para cambiar la página del lector (sandbox sin allow-top-navigation)
    const extra = `sandbox="allow-scripts allow-same-origin allow-popups allow-forms" allow="fullscreen"`
    if (!ancho) {
      return `<figure class="insert insert--interactivo">${marco(e.src, 'Contenido interactivo', `height="${alto}" ${extra}`)}${pie(node.fields.pie)}</figure>`
    }
    // Hecho para un ancho fijo: se dibuja a ese tamaño y se achica (el sitio calcula la escala)
    return `<figure class="insert insert--interactivo insert--fijo" style="--ancho:${ancho};--alto:${alto}"><div class="interactivo-marco">${marco(e.src, 'Contenido interactivo', `width="${ancho}" height="${alto}" ${extra}`)}</div>${pie(node.fields.pie)}</figure>`
  },
  destacado: ({ node }) => {
    const texto = limpiar(node.fields.texto)
    if (!texto) return ''
    const parrafos = texto.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')
    return `<aside class="insert insert--destacado">${limpiar(node.fields.titulo) ? `<h3>${esc(node.fields.titulo)}</h3>` : ''}${parrafos}</aside>`
  },
}

/* ---------- Fotos dentro del texto ---------- */

type FotoTexto = { url?: string | null; alt?: string | null; credito?: string | null; mimeType?: string | null; width?: number | null; height?: number | null; filename?: string | null }

/** Foto subida o pegada en el texto de la nota: imagen con su crédito abajo. */
const TIPOS: Record<string, string> = { pdf: 'PDF', doc: 'Word', docx: 'Word', odt: 'Documento', xls: 'Excel', xlsx: 'Excel', ods: 'Planilla', ppt: 'PowerPoint', pptx: 'PowerPoint', txt: 'Texto', csv: 'CSV' }

const peso = (b?: number | null) =>
  !b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`

/** Archivo para descargar (PDF, Word, Excel...): recuadro con nombre, tipo, peso y botón. */
function archivoHtml(f: FotoTexto & { titulo?: string | null; filesize?: number | null }) {
  const ext = (f.filename ?? '').split('.').pop()?.toLowerCase() ?? ''
  const tipo = TIPOS[ext] ?? (ext ? ext.toUpperCase() : 'Archivo')
  const nombre = limpiar(f.titulo) || (f.filename ?? 'Archivo').replace(/\.[^.]+$/, '')
  const datos = [tipo, peso(f.filesize)].filter(Boolean).join(' · ')
  return `<a class="insert insert--archivo" href="${esc(f.url)}" target="_blank" rel="noopener"><span class="archivo-icono" aria-hidden="true">${esc(ext.slice(0, 4).toUpperCase() || 'DOC')}</span><span class="archivo-texto"><strong>${esc(nombre)}</strong><small>${esc(datos)}</small></span><span class="archivo-abrir">Abrir</span></a>`
}

export const CONVERSOR_FOTO = ({ node }: { node: { value?: unknown } }) => {
  const f = node.value as FotoTexto | null
  if (!f || typeof f !== 'object' || !f.url) return ''
  if (f.mimeType && !f.mimeType.startsWith('image')) return archivoHtml(f)
  const medidas = f.width && f.height ? ` width="${f.width}" height="${f.height}"` : ''
  return `<figure class="insert insert--foto"><img src="${esc(f.url)}" alt="${esc(f.alt ?? '')}"${medidas} loading="lazy" decoding="async">${pie(f.credito)}</figure>`
}

/**
 * Al leer la nota, las fotos del texto todavía vienen como número: se buscan
 * antes de pasar el texto a HTML para que el sitio las muestre.
 */
export async function completarFotos(
  nodo: unknown,
  buscar: (coleccion: string, id: number | string) => Promise<unknown>,
  altPorDefecto = '',
): Promise<unknown> {
  if (Array.isArray(nodo)) return Promise.all(nodo.map((n) => completarFotos(n, buscar, altPorDefecto)))
  if (!nodo || typeof nodo !== 'object') return nodo
  const n = nodo as Record<string, unknown>
  const copia: Record<string, unknown> = { ...n }
  if (n.type === 'upload' && (typeof n.value === 'number' || typeof n.value === 'string')) {
    copia.value = await buscar(String(n.relationTo ?? 'media'), n.value).catch(() => null)
  }
  // Foto sin descripción: se usa el título de la nota
  if (n.type === 'upload' && copia.value && typeof copia.value === 'object' && !(copia.value as { alt?: string }).alt) {
    copia.value = { ...(copia.value as object), alt: altPorDefecto }
  }
  if (n.children) copia.children = await completarFotos(n.children, buscar, altPorDefecto)
  if (n.root) copia.root = await completarFotos(n.root, buscar, altPorDefecto)
  return copia
}
