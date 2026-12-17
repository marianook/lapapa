'use client'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React from 'react'

const SITIO = (process.env.NEXT_PUBLIC_SITIO_URL || '').replace(/\/$/, '')

/** Accesos a la nota: vista previa (aunque sea borrador) y la nota en el sitio (si está publicada). */
export function VerEnSitio() {
  const { id, hasPublishedDoc } = useDocumentInfo()
  const numero = useFormFields(([f]) => f?.numero?.value as number | undefined)
  const slug = useFormFields(([f]) => f?.slug?.value as string | undefined)
  if (!id) return null
  const enSitio = SITIO && hasPublishedDoc && numero && slug ? `${SITIO}/nota/${numero}/${slug}` : null
  return (
    <div className="lp-ver">
      <a className="lp-ver__btn" href={`/vista-previa/${id}`} target="_blank" rel="noopener">
        Vista previa
      </a>
      {enSitio ? (
        <a className="lp-ver__btn lp-ver__btn--sitio" href={enSitio} target="_blank" rel="noopener">
          Ver en el sitio ↗
        </a>
      ) : (
        <p className="lp-ver__nota">{hasPublishedDoc ? 'El enlace al sitio aparece cuando esté configurada la dirección del sitio.' : 'Cuando la publiques, acá aparece el enlace a la nota en el sitio.'}</p>
      )}
    </div>
  )
}
