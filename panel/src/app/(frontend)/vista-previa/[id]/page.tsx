import config from '@payload-config'
import { headers as getHeaders } from 'next/headers.js'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import Script from 'next/script'
import React from 'react'
import './vista-previa.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Vista previa · Panel La Papa', robots: { index: false, follow: false } }

const TZ = 'America/Argentina/Tucuman'

/** Muestra una nota (aunque sea borrador) con el aspecto del sitio. Solo para usuarios del panel. */
export default async function VistaPrevia({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await getHeaders() })
  if (!user) redirect(`/admin/login?redirect=${encodeURIComponent(`/vista-previa/${id}`)}`)

  let nota: any
  try {
    nota = await payload.findByID({ collection: 'notas', id, draft: true, depth: 1, user, overrideAccess: false })
  } catch {
    notFound()
  }
  if (!nota) notFound()

  const foto = typeof nota.foto === 'object' ? nota.foto : null
  const src = foto?.sizes?.grande?.url || foto?.sizes?.tarjeta?.url || foto?.url
  const seccion = typeof nota.seccion === 'object' ? nota.seccion : null
  const fecha = nota.fechaPublicacion
    ? new Date(nota.fechaPublicacion).toLocaleString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ }).replace('.', '')
    : ''
  const borrador = nota._status !== 'published'

  return (
    <div className="vp">
      <div className={`vp-aviso ${borrador ? 'vp-aviso--borrador' : ''}`}>
        <span>{borrador ? 'Vista previa · BORRADOR (no está publicado)' : 'Vista previa · Publicada'}</span>
        <a href={`/admin/collections/notas/${id}`}>← Volver a editar</a>
      </div>
      <header className="vp-cabecera">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/lapapa-main.svg" alt="La Papa Noticias" width={84} height={75} />
      </header>
      <article className="vp-nota">
        {seccion?.nombre && <p className="vp-seccion">{seccion.nombre}</p>}
        {nota.volanta && <p className="vp-volanta">● {nota.volanta}</p>}
        <h1>{nota.titulo || 'Sin título'}</h1>
        {nota.bajada && <p className="vp-bajada">{nota.bajada}</p>}
        <p className="vp-firma">
          Por <strong>{nota.firmaPublica?.nombre ?? 'Redacción La Papa'}</strong>
          {fecha && <> · {fecha}</>}
        </p>
        {src && (
          <figure className="vp-foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={foto?.alt || nota.titulo || ''} />
            {(nota.epigrafe || foto?.credito) && <figcaption>{nota.epigrafe}{foto?.credito ? ` Foto: ${foto.credito}` : ''}</figcaption>}
          </figure>
        )}
        <div className="vp-cuerpo" dangerouslySetInnerHTML={{ __html: nota.cuerpoHtml || '' }} />
        {/* Los scripts dentro del HTML no se ejecutan acá: se cargan aparte */}
        {/twitter-tweet/.test(nota.cuerpoHtml || '') && <Script src="https://platform.twitter.com/widgets.js" strategy="lazyOnload" />}
        {/instagram-media/.test(nota.cuerpoHtml || '') && <Script src="https://www.instagram.com/embed.js" strategy="lazyOnload" />}
        {/tiktok-embed/.test(nota.cuerpoHtml || '') && <Script src="https://www.tiktok.com/embed.js" strategy="lazyOnload" />}
        {nota.temas?.length > 0 && (
          <p className="vp-temas">{nota.temas.map((t: string) => <span key={t}>#{t}</span>)}</p>
        )}
      </article>
    </div>
  )
}
