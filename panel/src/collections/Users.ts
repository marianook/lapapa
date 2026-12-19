import type { Access, CollectionConfig } from 'payload'

export type Rol = 'admin' | 'editor' | 'periodista'

export const esAdmin: Access = ({ req }) => req.user?.rol === 'admin'
export const puedePublicar = (rol?: string) => rol === 'admin' || rol === 'editor'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Usuario', plural: 'Usuarios' },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'username', 'rol'],
    group: 'Administración',
  },
  // Se entra con nombre de usuario (o con el mail, si se cargó uno)
  auth: { loginWithUsername: { allowEmailLogin: true, requireEmail: false } },
  access: {
    // Cada uno ve los usuarios (para elegir autor); solo el administrador los gestiona
    read: ({ req }) => Boolean(req.user),
    create: esAdmin,
    delete: esAdmin,
    update: ({ req, id }) => req.user?.rol === 'admin' || req.user?.id === id,
  },
  fields: [
    { name: 'nombre', type: 'text', required: true, label: 'Nombre', admin: { description: 'Solo se ve dentro del panel. Las notas salen firmadas como «Redacción La Papa».' } },
    {
      name: 'rol',
      type: 'select',
      required: true,
      // Sin sesión (pantalla del primer usuario) viene elegido Administrador
      defaultValue: ({ user }) => (user ? 'periodista' : 'admin'),
      label: 'Rol',
      options: [
        { label: 'Administrador', value: 'admin' },
        { label: 'Editor (puede publicar)', value: 'editor' },
        { label: 'Periodista (escribe, no publica)', value: 'periodista' },
      ],
      access: {
        // Solo el administrador cambia roles
        update: ({ req }) => req.user?.rol === 'admin',
      },
      admin: { description: 'El periodista guarda borradores; un editor o administrador los publica.' },
    },
    { name: 'cargo', type: 'text', admin: { hidden: true } },
  ],
  hooks: {
    beforeChange: [
      // El primer usuario que se crea es administrador
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) data.rol = 'admin'
        }
        return data
      },
    ],
  },
}
