import type { GlobalConfig } from 'payload'
import { avisarAlSitio } from '../lib/avisarAlSitio'

/** Bloques que se pueden poner en la columna derecha del sitio. */
export const BLOQUES_COLUMNA = [
  { value: 'aviso-caja', label: 'Publicidad · lugar 2 · Lateral arriba (300×250)' },
  { value: 'aviso-vertical', label: 'Publicidad · lugar 3 · Lateral vertical (320×480)' },
  { value: 'masLeido', label: 'Lo más leído' },
  { value: 'dolar', label: 'Cotizaciones del dólar' },
  { value: 'html', label: 'Código HTML / video de YouTube' },
]

/** Lo que se muestra si nunca se guardó la columna. */
export const COLUMNA_INICIAL = [{ tipo: 'aviso-caja' }, { tipo: 'masLeido' }, { tipo: 'aviso-vertical' }]

export const Columna: GlobalConfig = {
  slug: 'columna',
  label: 'Columna derecha',
  admin: {
    group: 'Publicidad',
    description: 'Qué aparece en la columna derecha del sitio (portada, secciones y notas) y en qué orden. Arrastrá los bloques desde los puntitos para cambiarlos de lugar.',
  },
  access: {
    read: () => true,
    update: ({ req }) => req.user?.rol === 'admin' || req.user?.rol === 'editor',
  },
  fields: [
    {
      name: 'bloques',
      type: 'array',
      label: 'Bloques, de arriba hacia abajo',
      labels: { singular: 'Bloque', plural: 'Bloques' },
      defaultValue: COLUMNA_INICIAL,
      admin: {
        initCollapsed: false,
        description: 'Si el último bloque es una publicidad, en computadora queda fija mientras se baja la página.',
        components: { RowLabel: '/components/BloqueColumna#BloqueColumna' },
      },
      fields: [
        { name: 'tipo', type: 'select', required: true, label: 'Qué mostrar', options: BLOQUES_COLUMNA },
        {
          name: 'titulo',
          type: 'text',
          label: 'Título (opcional)',
          admin: { condition: (_, s) => s?.tipo === 'html', description: 'Aparece arriba del bloque. Ej.: Escuchanos en vivo' },
        },
        {
          name: 'codigo',
          type: 'code',
          label: 'Código',
          admin: {
            language: 'html',
            condition: (_, s) => s?.tipo === 'html',
            description: 'Pegá el código de Google AdSense, el código «Insertar» de un video de YouTube o cualquier HTML.',
          },
        },
      ],
    },
    { name: 'previa', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/BloqueColumna#PreviaColumna' } } },
  ],
  hooks: { afterChange: [async ({ req }) => { await avisarAlSitio(req, 'columna derecha') }] },
}
