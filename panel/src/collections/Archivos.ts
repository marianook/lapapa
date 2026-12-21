import type { CollectionConfig } from 'payload'

/**
 * Archivos para descargar desde una nota: PDF, Word, Excel, PowerPoint, etc.
 * Se insertan en el texto con "+ Insertar → Subir" y en el sitio aparecen
 * como un recuadro con el nombre y el botón para abrirlo.
 */
export const Archivos: CollectionConfig = {
  slug: 'archivos',
  labels: { singular: 'Archivo', plural: 'Archivos' },
  admin: { group: 'Contenido', useAsTitle: 'titulo', defaultColumns: ['titulo', 'filename', 'filesize'] },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.rol === 'admin' || req.user?.rol === 'editor',
  },
  fields: [
    {
      name: 'titulo',
      type: 'text',
      label: 'Nombre para mostrar',
      admin: { description: 'Cómo se ve en la nota. Ej.: "Resolución del Ministerio de Educación". Si queda vacío, se usa el nombre del archivo.' },
    },
  ],
  upload: {
    mimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.oasis.opendocument.text',
      'application/vnd.oasis.opendocument.spreadsheet',
      'text/plain',
      'text/csv',
    ],
  },
}
