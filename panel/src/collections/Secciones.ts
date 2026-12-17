import type { CollectionConfig } from 'payload'
import { slugify } from '../lib/slugify'

export const Secciones: CollectionConfig = {
  slug: 'secciones',
  labels: { singular: 'Sección', plural: 'Secciones' },
  admin: { useAsTitle: 'nombre', defaultColumns: ['nombre', 'slug', 'orden'], group: 'Contenido' },
  defaultSort: 'orden',
  access: {
    read: () => true,
    create: ({ req }) => req.user?.rol === 'admin',
    update: ({ req }) => req.user?.rol === 'admin',
    delete: ({ req }) => req.user?.rol === 'admin',
  },
  fields: [
    { name: 'nombre', type: 'text', required: true, label: 'Nombre' },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      label: 'Dirección',
      admin: { position: 'sidebar', description: 'Se arma sola con el nombre. Ej.: /seccion/politica' },
      hooks: { beforeValidate: [({ value, data }) => value || (data?.nombre ? slugify(data.nombre) : value)] },
    },
    { name: 'descripcion', type: 'textarea', label: 'Descripción', admin: { description: 'Aparece debajo del título de la sección.' } },
    { name: 'orden', type: 'number', defaultValue: 50, label: 'Orden en el menú', admin: { position: 'sidebar', description: 'Más chico, más a la izquierda.' } },
  ],
}
