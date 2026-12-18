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
  },
}
