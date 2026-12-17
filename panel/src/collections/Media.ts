import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Foto', plural: 'Fotos' },
  admin: { group: 'Contenido', defaultColumns: ['filename', 'alt', 'credito'] },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.rol === 'admin' || req.user?.rol === 'editor',
  },
  fields: [
    { name: 'alt', type: 'text', required: true, label: 'Descripción de la foto', admin: { description: 'Qué se ve en la foto. Lo leen Google y las personas con lectores de pantalla.' } },
    { name: 'credito', type: 'text', label: 'Crédito', admin: { description: 'Ej.: Foto: Prensa Gobierno de Tucumán' } },
  ],
  upload: {
    mimeTypes: ['image/*'],
    // Se generan versiones livianas automáticamente
    imageSizes: [
      { name: 'miniatura', width: 400, height: 300, position: 'centre', formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'tarjeta', width: 800, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'grande', width: 1600, formatOptions: { format: 'webp', options: { quality: 78 } } },
    ],
    adminThumbnail: 'miniatura',
    focalPoint: true,
  },
}
