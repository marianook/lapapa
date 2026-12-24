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
    {
      name: 'alt',
      type: 'text',
      label: 'Descripción de la foto (opcional)',
      admin: { description: 'Qué se ve en la foto. Si queda vacía, se usa el título de la nota.' },
      // En la base la columna sigue sin admitir vacíos (cambiarla obliga a rehacer la tabla de
      // fotos, y en D1 eso puede borrar las fotos de las notas): si no se escribe nada, se guarda "".
      hooks: { beforeChange: [({ value }) => value ?? ''] },
    },
    { name: 'credito', type: 'text', label: 'Crédito', admin: { description: 'Ej.: Foto: Prensa Gobierno de Tucumán' } },
  ],
  upload: {
    mimeTypes: ['image/*'],
    // «Pegar URL» de una foto de otro sitio (por ejemplo, prensa del gobierno): el navegador no
    // puede bajarla directo (esos sitios no lo permiten), así que la baja el panel. La lista
    // acepta cualquier dirección http(s): un ítem con hostname vacío coincide con todos.
    // Solo lo puede usar un usuario con sesión iniciada y permiso para subir fotos.
    pasteURL: { allowList: [{ hostname: '', protocol: 'https' }, { hostname: '', protocol: 'http' }] },
  },
}
