import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { r2Storage } from '@payloadcms/storage-r2'
import { getCloudflareContext, type CloudflareContext } from '@opennextjs/cloudflare'
import fs from 'fs'
import { es } from '@payloadcms/translations/languages/es'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Archivos } from './collections/Archivos'
import { Notas } from './collections/Notas'
import { Secciones } from './collections/Secciones'
import { Publicidades } from './collections/Publicidades'
import { Portada } from './globals/Portada'
import { Columna } from './globals/Columna'
import { seccionesIniciales } from './seed'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Base de datos (D1) y fotos (R2) de Cloudflare.
// En Cloudflare se toman del Worker; en la computadora y al usar la línea de comandos, de Wrangler.
const esLineaDeComandos = process.argv.some((v) => {
  try {
    const r = fs.existsSync(v) ? fs.realpathSync(v) : ''
    return r.endsWith(path.join('payload', 'bin.js')) || r.endsWith(path.join('next', 'dist', 'bin', 'next'))
  } catch {
    return false
  }
})
const esProduccion = process.env.NODE_ENV === 'production'

const cloudflare: CloudflareContext =
  esLineaDeComandos || !esProduccion
    ? await import(/* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`).then(({ getPlatformProxy }) =>
        getPlatformProxy({ environment: process.env.CLOUDFLARE_ENV, remoteBindings: esProduccion && process.env.D1_REMOTO === '1' }),
      )
    : await getCloudflareContext({ async: true })

// Registros en una sola línea (los muestra Cloudflare en "Observability")
const registro =
  (nivel: string, fn: typeof console.log) => (obj: object | string, msg?: string) =>
    fn(JSON.stringify(typeof obj === 'string' ? { level: nivel, msg: obj } : { level: nivel, ...obj, msg: msg ?? (obj as { msg?: string }).msg }))
const registroCloudflare = {
  level: process.env.PAYLOAD_LOG_LEVEL || 'info',
  trace: registro('trace', console.debug),
  debug: registro('debug', console.debug),
  info: registro('info', console.log),
  warn: registro('warn', console.warn),
  error: registro('error', console.error),
  fatal: registro('fatal', console.error),
  silent: () => {},
} as any

export default buildConfig({
  // Cloudflare Workers admite como máximo 100.000 vueltas de PBKDF2
  auth: { passwordHashIterations: 100000 },
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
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
  i18n: {
    supportedLanguages: { es },
    fallbackLanguage: 'es',
    translations: {
      es: {
        error: {
          // Pasa sobre todo al pegar una URL y tocar Guardar sin tocar antes «Añadir archivo»
          noFilesUploaded:
            'Falta la foto. Si pegaste una dirección (URL), tocá «Añadir archivo» y esperá a que aparezca la foto antes de Guardar.',
        },
      },
    },
  },
  collections: [Notas, Secciones, Media, Archivos, Publicidades, Users],
  globals: [Portada, Columna],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  // Los cambios de estructura de la base se aplican al desplegar (npm run deploy), no al abrir el panel
  db: sqliteD1Adapter({ binding: cloudflare.env.D1, push: false }),
  logger: esProduccion ? registroCloudflare : undefined,
  plugins: [r2Storage({ bucket: cloudflare.env.R2 as any, collections: { media: true, archivos: true } })],
  onInit: async (payload) => {
    // Primera vez: carga las secciones del sitio
    const { totalDocs } = await payload.count({ collection: 'secciones' })
    if (totalDocs === 0) {
      for (const s of seccionesIniciales) await payload.create({ collection: 'secciones', data: s })
      payload.logger.info(`Secciones iniciales cargadas (${seccionesIniciales.length}).`)
    }
  },
})
