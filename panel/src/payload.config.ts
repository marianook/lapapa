import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { es } from '@payloadcms/translations/languages/es'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Notas } from './collections/Notas'
import { Secciones } from './collections/Secciones'
import { Publicidades } from './collections/Publicidades'
import { Portada } from './globals/Portada'
import { migrations } from './migrations'
import { seccionesIniciales } from './seed'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// En Vercel (Neon Postgres) hay DATABASE_URL o POSTGRES_URL; en la computadora se usa un archivo SQLite.
const pgUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
const usaPostgres = pgUrl.startsWith('postgres')

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ''),
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: {
      titleSuffix: ' · Panel La Papa',
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/favicon.svg' }],
    },
    components: {
      graphics: { Logo: '/components/Marca#Logo', Icon: '/components/Marca#Icono' },
      // Inicio pensado para la redacción y botón de modo claro/oscuro
      beforeDashboard: ['/components/Inicio#Inicio'],
      actions: ['/components/TemaToggle#TemaToggle'],
    },
    dateFormat: "d 'de' MMMM yyyy, HH:mm",
    // Sin Gravatar: no se envían los mails del equipo a un servicio externo
    avatar: 'default',
  },
  i18n: { supportedLanguages: { es }, fallbackLanguage: 'es' },
  collections: [Notas, Secciones, Media, Publicidades, Users],
  globals: [Portada],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: usaPostgres
    ? postgresAdapter({ pool: { connectionString: pgUrl }, prodMigrations: migrations })
    : sqliteAdapter({ client: { url: process.env.SQLITE_URL || 'file:./lapapa-panel.db' } }),
  sharp,
  plugins: [
    // Fotos en Vercel Blob cuando existe el token; si no, en una carpeta local
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
  ],
  onInit: async (payload) => {
    // Primera vez: carga las secciones del sitio
    const { totalDocs } = await payload.count({ collection: 'secciones' })
    if (totalDocs === 0) {
      for (const s of seccionesIniciales) await payload.create({ collection: 'secciones', data: s })
      payload.logger.info(`Secciones iniciales cargadas (${seccionesIniciales.length}).`)
    }
  },
})
