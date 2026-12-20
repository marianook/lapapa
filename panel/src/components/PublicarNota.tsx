'use client'
import { PublishButton, toast, useConfig, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useRef } from 'react'

/**
 * Botón "Publicar" de las notas: usa el botón normal de Payload y, si la
 * publicación sale bien, avisa con un cartel y vuelve a la lista de notas.
 */
export function PublicarNota(props: React.ComponentProps<typeof PublishButton>) {
  const { savedDocumentData } = useDocumentInfo()
  const { config } = useConfig()
  const router = useRouter()
  const esperando = useRef(false)
  const anterior = useRef(savedDocumentData)

  useEffect(() => {
    // Solo reacciona cuando cambian los datos guardados después de apretar Publicar
    if (savedDocumentData === anterior.current) return
    anterior.current = savedDocumentData
    if (!esperando.current) return
    esperando.current = false
    if (savedDocumentData?._status !== 'published') return
    const titulo = typeof savedDocumentData?.titulo === 'string' ? savedDocumentData.titulo : ''
    toast.success(titulo ? `Nota publicada: «${titulo}»` : 'Nota publicada', {
      description: 'En unos minutos aparece en el sitio.',
      duration: 6000,
    })
    router.push(`${config.routes.admin}/collections/notas`)
  }, [savedDocumentData, config.routes.admin, router])

  return (
    <div
      style={{ display: 'contents' }}
      onClickCapture={(e) => {
        // Marca solo los clics en el botón principal de publicar
        const boton = (e.target as HTMLElement).closest('button')
        if (boton && !boton.closest('.popup')) esperando.current = true
      }}
    >
      <PublishButton {...props} />
    </div>
  )
}
