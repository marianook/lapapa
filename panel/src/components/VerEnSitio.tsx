'use client'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React from 'react'

// El sitio ya está en su dominio definitivo
const SITIO = 'https://www.lapapa.com.ar'

/** Accesos a la nota: vista previa (aunque sea borrador), la nota en el sitio y compartirla en X (si está publicada). */
export function VerEnSitio() {
  const { id, hasPublishedDoc } = useDocumentInfo()
  const numero = useFormFields(([f]) => f?.numero?.value as number | undefined)
  const slug = useFormFields(([f]) => f?.slug?.value as string | undefined)
  const titulo = useFormFields(([f]) => f?.titulo?.value as string | undefined)
  if (!id) return null
  const enSitio = hasPublishedDoc && numero && slug ? `${SITIO}/nota/${numero}/${slug}` : null
  // Abre X con el post armado (título + enlace); se publica desde la cuenta abierta en X, sin costo
  const enX = enSitio ? `https://x.com/intent/post?${new URLSearchParams({ text: titulo || '', url: enSitio })}` : null
  return (
    <div className="lp-ver">
      <a className="lp-ver__btn" href={`/vista-previa/${id}`} target="_blank" rel="noopener">
        Vista previa
      </a>
      {enSitio && enX ? (
        <>
          <a className="lp-ver__btn lp-ver__btn--sitio" href={enSitio} target="_blank" rel="noopener">
            Ver en el sitio ↗
          </a>
          <a className="lp-ver__btn lp-ver__btn--x" href={enX} target="_blank" rel="noopener">
            Compartir en X
          </a>
          <p className="lp-ver__nota">Antes de compartir, esperá unos 3 minutos después de publicar: es lo que tarda la nota en aparecer en el sitio (y así X muestra la foto).</p>
        </>
      ) : (
        <p className="lp-ver__nota">Cuando la publiques, acá aparecen el enlace a la nota en el sitio y el botón para compartirla en X.</p>
      )}
    </div>
  )
}
