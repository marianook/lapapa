import type { CollectionConfig } from 'payload'
import { avisarAlSitio } from '../lib/avisarAlSitio'

/** Espacios del sitio donde puede ir un aviso (los mismos que muestra el sitio, con el mismo número). */
export const LUGARES = [
  { value: 'banner', numero: 1, nombre: 'Banner de portada', donde: 'Ancho completo, arriba de todo: debajo del menú y antes de la primera nota. Solo en la portada.', medida: '1320×120' },
  { value: 'caja', numero: 2, nombre: 'Lateral arriba', donde: 'Columna derecha (portada, secciones y notas). Su lugar en la columna se elige en «Columna derecha».', medida: '300×250' },
  { value: 'vertical', numero: 3, nombre: 'Lateral vertical', donde: 'Columna derecha, alto. Si es el último bloque de la columna, queda fijo al bajar.', medida: '320×480 o 300×600' },
  { value: 'feed', numero: 4, nombre: 'Entre las notas', donde: 'Mezclado con las notas: tres en la portada y dos en cada sección.', medida: '300×250 o 300×300' },
  { value: 'nota-arriba', numero: 5, nombre: 'Principio de la nota', donde: 'En cada nota, entre la foto principal y el comienzo del texto.', medida: '728×90 o 300×250' },
  { value: 'nota', numero: 6, nombre: 'Final de la nota', donde: 'Al terminar el texto de cada nota.', medida: '300×250 o 728×90' },
  // Lugares que tenía el sitio anterior (entre paréntesis, su número de entonces)
  { value: 'cabecera', numero: 7, nombre: 'Cabecera, debajo del logo (era el 850)', donde: 'Arriba de todo, debajo del logo, en todas las páginas. Solo en computadora.', medida: '728×90 o 970×90' },
  { value: 'popup', numero: 8, nombre: 'Ventana emergente / popup (era el 700)', donde: 'Se abre sobre la página, una sola vez por día a cada persona, y se cierra con la X o tocando afuera.', medida: '600×600 o 800×600' },
  { value: 'doble', numero: 9, nombre: 'Dos banners lado a lado (era el 921)', donde: 'Portada, debajo del banner 1: dos espacios, uno al lado del otro. Cargá un aviso para cada lado (no se repite el mismo en los dos).', medida: '640×100 cada uno' },
  { value: 'destacadas-antes', numero: 10, nombre: 'Banner antes de las destacadas (era el 911)', donde: 'Portada, justo antes de las notas destacadas. Si cargás varios avisos, van pasando solos cada 7 segundos (como un slider).', medida: '1320×120' },
  { value: 'destacadas-despues', numero: 11, nombre: 'Banner debajo de las destacadas (era el 501)', donde: 'Portada, después de las notas destacadas y «Lo último».', medida: '1320×120' },
  { value: 'secciones-antes', numero: 12, nombre: 'Banner antes de las secciones (era el 910)', donde: 'Portada, después del clima y el dólar, antes de los bloques de secciones.', medida: '1320×120' },
  { value: 'pie', numero: 13, nombre: 'Final de la página (era el 8001)', donde: 'Al final de todas las páginas, justo antes del pie (QR, sellos, etc.).', medida: '1320×120 o 300×250' },
  { value: 'listado', numero: 14, nombre: 'Debajo de las noticias del listado (eran el 10000001 al 10000016)', donde: 'Portada, en «Ver más»: un aviso cada 2 noticias, hasta 16. Cada aviso sale una vez: con 3 avisos cargados se ven 3 espacios.', medida: '728×90 o 300×250' },
] as const

export const UBICACIONES = LUGARES.map((l) => ({ label: `${l.numero} · ${l.nombre} (${l.medida})`, value: l.value }))

const puedeGestionar = (rol?: string) => rol === 'admin' || rol === 'editor'

export const Publicidades: CollectionConfig = {
  slug: 'publicidades',
  labels: { singular: 'Publicidad', plural: 'Publicidades' },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'ubicaciones', 'activa', 'hasta', 'clics'],
    // Mapa con los lugares numerados y qué aviso hay en cada uno
    components: { beforeList: ['/components/MapaPublicidad#MapaPublicidad'] },
    group: 'Publicidad',
    description: 'Avisos que aparecen en los espacios del sitio. Se muestran solo entre las fechas elegidas; si hay varios en el mismo lugar, se van alternando.',
  },
  defaultSort: '-createdAt',
  access: {
    // El sitio necesita leer los avisos activos; el equipo ve todos
    read: ({ req }) => (req.user ? true : { activa: { equals: true } }),
    create: ({ req }) => puedeGestionar(req.user?.rol),
    update: ({ req }) => puedeGestionar(req.user?.rol),
    delete: ({ req }) => puedeGestionar(req.user?.rol),
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'nombre', type: 'text', required: true, label: 'Nombre del aviso', admin: { width: '50%', description: 'Para identificarlo en el panel. Ej.: Supermercado X — diciembre' } },
        { name: 'anunciante', type: 'text', label: 'Anunciante', admin: { width: '50%' } },
      ],
    },
    {
      name: 'ubicaciones',
      type: 'select',
      hasMany: true,
      required: true,
      label: 'Dónde aparece',
      options: UBICACIONES,
      admin: { description: 'El número es el del mapa de la lista de publicidades. Podés elegir más de un lugar.' },
    },
    // Deja elegido el lugar cuando se llega desde «+ Agregar aviso acá» (no se guarda nada)
    { name: 'lugarDesdeEnlace', type: 'ui', admin: { components: { Field: '/components/LugarDesdeEnlace#LugarDesdeEnlace' } } },
    {
      name: 'tipo',
      type: 'radio',
      defaultValue: 'imagen',
      label: 'Tipo de aviso',
      options: [
        { label: 'Imagen con enlace', value: 'imagen' },
        { label: 'Código (Google AdSense u otro)', value: 'codigo' },
      ],
      admin: { layout: 'horizontal' },
    },
    {
      type: 'row',
      admin: { condition: (_, s) => s?.tipo !== 'codigo' },
      fields: [
        { name: 'imagen', type: 'upload', relationTo: 'media', label: 'Imagen para computadora', admin: { width: '50%', description: 'Conviene el doble de la medida del lugar (está en el mapa), para que se vea nítida. Ej.: banners anchos 1456×180 · Lateral arriba 600×500 · Lateral vertical 640×960 · Entre las notas 600×500 · Popup 1200×1200' } },
        { name: 'imagenCelular', type: 'upload', relationTo: 'media', label: 'Imagen para celular (opcional)', admin: { width: '50%', description: 'Banner: 640×200. En los demás espacios no hace falta. Si falta, se usa la de computadora.' } },
      ],
    },
    {
      name: 'enlace',
      type: 'text',
      label: 'Enlace al tocar el aviso',
      admin: { condition: (_, s) => s?.tipo !== 'codigo', description: 'Dirección completa, con https://. Ej.: https://www.anunciante.com.ar' },
      validate: (v: string | null | undefined) => !v || /^https?:\/\/\S+$/i.test(v) || 'Tiene que empezar con https://',
    },
    {
      name: 'codigo',
      type: 'code',
      label: 'Código del aviso',
      admin: { language: 'html', condition: (_, s) => s?.tipo === 'codigo', description: 'Pegá el código tal cual te lo da Google AdSense u otra red de avisos.' },
    },

    // ---------- Barra lateral ----------
    { name: 'activa', type: 'checkbox', defaultValue: true, label: 'Activa', admin: { position: 'sidebar', description: 'Destildala para pausar el aviso sin borrarlo.' } },
    { name: 'desde', type: 'date', label: 'Mostrar desde', admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime', displayFormat: 'd MMM yyyy, HH:mm' } } },
    { name: 'hasta', type: 'date', label: 'Mostrar hasta', admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime', displayFormat: 'd MMM yyyy, HH:mm' }, description: 'Vacío: sin fecha de fin.' } },
    { name: 'peso', type: 'number', defaultValue: 1, min: 1, max: 10, label: 'Frecuencia', admin: { position: 'sidebar', description: 'Si comparte lugar con otros avisos: 1 = normal, 3 = sale el triple de veces.' } },
    { name: 'clics', type: 'number', defaultValue: 0, label: 'Clics', admin: { position: 'sidebar', readOnly: true, description: 'Veces que tocaron el aviso.' } },
  ],
  endpoints: [
    {
      // El sitio enlaza los avisos acá: se cuenta el clic y se redirige al anunciante
      path: '/:id/clic',
      method: 'get',
      handler: async (req) => {
        const id = req.routeParams?.id as string
        try {
          const ad = await req.payload.findByID({ collection: 'publicidades', id, depth: 0, overrideAccess: true, req })
          if (!ad?.enlace) return Response.json({ error: 'Aviso sin enlace' }, { status: 404 })
          await req.payload.update({
            collection: 'publicidades',
            id,
            data: { clics: (ad.clics ?? 0) + 1 },
            overrideAccess: true,
            context: { sinAvisarAlSitio: true },
            req,
          })
          return Response.redirect(ad.enlace, 302)
        } catch {
          return Response.json({ error: 'Aviso no encontrado' }, { status: 404 })
        }
      },
    },
  ],
  hooks: {
    afterChange: [
      async ({ req, context }) => {
        // Contar un clic no requiere volver a armar el sitio
        if (!context?.sinAvisarAlSitio) await avisarAlSitio(req, 'publicidad')
      },
    ],
    afterDelete: [async ({ req }) => { await avisarAlSitio(req, 'publicidad eliminada') }],
  },
}
