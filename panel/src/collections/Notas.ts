import { APIError, type CollectionConfig } from 'payload'
import { BlocksFeature, FixedToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { BLOQUES_INSERTAR, CONVERSORES_INSERTAR, CONVERSOR_FOTO, completarFotos } from '../lib/insertos'
import { slugify } from '../lib/slugify'
import { avisarAlSitio } from '../lib/avisarAlSitio'
import { puedePublicar } from './Users'

/**
 * Numeración: las notas nuevas continúan desde un número alto para no chocar
 * con las de Netfan mientras convivan. Al migrar, se puede seguir la numeración real.
 */
const PRIMER_NUMERO = 50001

export const Notas: CollectionConfig = {
  slug: 'notas',
  labels: { singular: 'Nota', plural: 'Notas' },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'seccion', '_status', 'fechaPublicacion', 'autor'],
    listSearchableFields: ['titulo', 'bajada', 'volanta'],
    group: 'Contenido',
    description: 'Escribí, guardá como borrador y publicá. El sitio se actualiza solo en alrededor de un minuto.',
    // Botón "Vista previa": muestra la nota (aunque sea borrador) con el aspecto del sitio
    preview: (doc) => (doc?.id ? `/vista-previa/${doc.id}` : null),
    // Al publicar: cartel de confirmación y vuelta a la lista de notas
    components: { edit: { PublishButton: '/components/PublicarNota#PublicarNota' } },
  },
  defaultSort: '-fechaPublicacion',
  versions: {
    drafts: { autosave: { interval: 3000 } },
    maxPerDoc: 30,
  },
  access: {
    // El sitio lee solo lo publicado; el equipo ve todo
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => {
      if (!req.user) return false
      if (puedePublicar(req.user.rol)) return true
      // El periodista edita solo sus notas
      return { autor: { equals: req.user.id } }
    },
    delete: ({ req }) => puedePublicar(req.user?.rol),
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'volanta', type: 'text', label: 'Volanta', admin: { width: '40%', description: 'Línea corta sobre el título. Ej.: Sesión especial' } },
        { name: 'seccion', type: 'relationship', relationTo: 'secciones', required: true, label: 'Sección', admin: { width: '60%' } },
      ],
    },
    { name: 'titulo', type: 'text', required: true, label: 'Título', maxLength: 180 },
    { name: 'contadorTitulo', type: 'ui', admin: { components: { Field: '/components/ContadorTitulo#ContadorTitulo' } } },
    { name: 'bajada', type: 'textarea', required: true, label: 'Bajada', maxLength: 400, admin: { description: 'Resumen de dos o tres líneas. Es lo que aparece en la portada y al compartir.' } },
    {
      type: 'row',
      fields: [
        { name: 'foto', type: 'upload', relationTo: 'media', label: 'Foto principal', admin: { width: '50%' } },
        { name: 'epigrafe', type: 'text', label: 'Epígrafe', admin: { width: '50%', description: 'Texto debajo de la foto.' } },
      ],
    },
    {
      name: 'cuerpo',
      type: 'richText',
      required: true,
      label: 'Texto de la nota',
      admin: { description: 'Para meter un video, un posteo de redes, un mapa o una caja destacada usá el botón «+ Insertar» de la barra, o escribí «/» al comienzo de un renglón.' },
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          // «Relación» (enlazar otro documento del panel) no se usa en notas y confunde
          ...defaultFeatures.filter((f) => f.key !== 'relationship'),
          FixedToolbarFeature(),
          BlocksFeature({ blocks: BLOQUES_INSERTAR }),
        ],
      }),
    },
    {
      name: 'cuerpoHtml',
      type: 'textarea',
      virtual: true,
      admin: { hidden: true },
      hooks: {
        afterRead: [async ({ siblingData, req }) => {
          if (!siblingData?.cuerpo) return ''
          // Las fotos del texto llegan como número: se buscan para poder mostrarlas.
          const cuerpo = await completarFotos(siblingData.cuerpo, (coleccion, id) =>
            req.payload.findByID({ collection: coleccion as 'media', id, depth: 0, req, overrideAccess: true }), siblingData.titulo ?? '')
          return convertLexicalToHTML({
            data: cuerpo as typeof siblingData.cuerpo,
            disableContainer: true,
            converters: ({ defaultConverters }) => ({ ...defaultConverters, upload: CONVERSOR_FOTO, blocks: CONVERSORES_INSERTAR }),
          })
        }],
      },
    },
    {
      name: 'temas',
      type: 'text',
      hasMany: true,
      label: 'Temas',
      admin: { description: 'Escribí un tema y apretá Enter. Usá siempre el mismo nombre: "Elecciones 2027", no a veces "Comicios".' },
    },

    // ---------- Barra lateral ----------
    { name: 'verEnSitio', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/VerEnSitio#VerEnSitio' } } },
    {
      name: 'enRevision',
      type: 'checkbox',
      label: 'Enviar a revisión',
      admin: { position: 'sidebar', description: 'Avisa a los editores que la nota está lista para publicar. Aparece en el Inicio del panel.' },
    },
    {
      name: 'fechaPublicacion',
      type: 'date',
      label: 'Fecha de publicación',
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime', displayFormat: 'd MMM yyyy, HH:mm' } },
    },
    { name: 'destacada', type: 'checkbox', label: 'Destacar en portada', admin: { position: 'sidebar' } },
    { name: 'ultimoMomento', type: 'checkbox', label: 'Último momento', admin: { position: 'sidebar', description: 'Aparece en la cinta roja de arriba y con la etiqueta «Último momento» en su tarjeta durante 2 horas desde la publicación. La última nota tildada se queda hasta que se tilde otra (como máximo 24 horas).' } },
    {
      name: 'autor',
      type: 'relationship',
      relationTo: 'users',
      label: 'Cargada por',
      admin: { position: 'sidebar', description: 'Solo se ve dentro del panel.' },
      defaultValue: ({ user }) => user?.id,
    },
    { name: 'firma', type: 'text', label: 'Firma (opcional)', admin: { position: 'sidebar', description: 'Dejalo vacío y la nota sale como «Redacción La Papa». Completalo solo si alguien firma la nota (ej.: un columnista invitado).' } },
    {
      // Firma que se muestra en el sitio: la escrita a mano o «Redacción La Papa» (nunca el usuario que la cargó)
      name: 'firmaPublica',
      type: 'json',
      virtual: true,
      admin: { hidden: true },
      hooks: {
        afterRead: [
          ({ siblingData }) => ({ nombre: siblingData?.firma?.trim() || 'Redacción La Papa', cargo: '' }),
        ],
      },
    },
    {
      name: 'slug',
      type: 'text',
      index: true,
      label: 'Dirección',
      admin: { position: 'sidebar', description: 'Se arma sola con el título.' },
      hooks: { beforeValidate: [({ value, data }) => value || (data?.titulo ? slugify(data.titulo) : value)] },
    },
    { name: 'numero', type: 'number', unique: true, index: true, label: 'Número de nota', admin: { position: 'sidebar', readOnly: true } },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        // El periodista no puede publicar
        if (data._status === 'published' && !puedePublicar(req.user?.rol) && originalDoc?._status !== 'published') {
          throw new APIError('Tu usuario puede guardar borradores, pero la publicación la hace un editor.', 403, null, true)
        }
        if (data._status === 'published') data.enRevision = false
        if (operation === 'create' && !data.numero) {
          const { docs } = await req.payload.find({ collection: 'notas', sort: '-numero', limit: 1, draft: true, req, depth: 0 })
          data.numero = Math.max(PRIMER_NUMERO - 1, docs[0]?.numero ?? 0) + 1
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        // Si se publicó o se modificó algo publicado, el sitio se vuelve a armar.
        // Los guardados automáticos de borradores no avisan.
        if (doc._status === 'published' || previousDoc?._status === 'published') await avisarAlSitio(req, `nota ${doc.numero}`)
        return doc
      },
    ],
    afterDelete: [async ({ doc, req }) => { await avisarAlSitio(req, `nota ${doc.numero} eliminada`) }],
  },
}
