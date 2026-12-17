import type { GlobalConfig } from 'payload'
import { avisarAlSitio } from '../lib/avisarAlSitio'

export const Portada: GlobalConfig = {
  slug: 'portada',
  label: 'Portada',
  admin: { group: 'Contenido', description: 'Lo que la redacción elige a mano para la portada.' },
  access: {
    read: () => true,
    update: ({ req }) => req.user?.rol === 'admin' || req.user?.rol === 'editor',
  },
  fields: [
    {
      name: 'temasDelDia',
      type: 'text',
      hasMany: true,
      label: 'Temas del día',
      admin: { description: 'Aparecen debajo del menú. Si queda vacío, se eligen solos según las notas más recientes.' },
    },
  ],
  hooks: { afterChange: [async ({ req }) => { await avisarAlSitio(req, 'portada') }] },
}
