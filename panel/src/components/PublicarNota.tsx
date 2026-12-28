'use client'
import { PublishButton, toast, useConfig, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

const SITIO = 'https://www.lapapa.com.ar'

/**
 * Botón "Publicar" de las notas: usa el botón normal de Payload y, si la
 * publicación sale bien, avisa con un cartel, pregunta si se comparte en X
 * y vuelve a la lista de notas.
 */
export function PublicarNota(props: React.ComponentProps<typeof PublishButton>) {
  const { savedDocumentData, hasPublishedDoc } = useDocumentInfo()
  const { config } = useConfig()
  const router = useRouter()
  const esperando = useRef(false)
  const anterior = useRef(savedDocumentData)
  // Post de X ya armado para la nota recién publicada (si hay, se muestra la pregunta)
  const [enX, setEnX] = useState<string | null>(null)
  const irALista = () => {
    setEnX(null)
    router.push(`${config.routes.admin}/collections/notas`)
  }

  // ¿La nota ya estaba publicada antes de este clic? (entonces es una corrección: no se pregunta por X)
  const yaPublicada = useRef(false)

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
    const { numero, slug } = savedDocumentData as { numero?: number; slug?: string }
    if (numero && slug && !yaPublicada.current) {
      const url = `${SITIO}/nota/${numero}/${slug}`
      setEnX(`https://x.com/intent/post?${new URLSearchParams({ text: titulo, url })}`)
    } else router.push(`${config.routes.admin}/collections/notas`)
  }, [savedDocumentData, config.routes.admin, router])

  return (
    <div
      style={{ display: 'contents' }}
      onClickCapture={(e) => {
        // Marca solo los clics en el botón principal de publicar
        const boton = (e.target as HTMLElement).closest('button')
        if (boton && !boton.closest('.popup')) {
          esperando.current = true
          yaPublicada.current = hasPublishedDoc
        }
      }}
    >
      <PublishButton {...props} />
      {enX && (
        <div className="lp-preguntaX" role="dialog" aria-modal="true" aria-labelledby="lp-preguntaX-titulo">
          <div className="lp-preguntaX__caja">
            <h2 id="lp-preguntaX-titulo">¿Compartir también en X?</h2>
            <p>Se abre X con el título y el enlace de la nota ya escritos. Solo tenés que tocar «Postear».</p>
            <div className="lp-preguntaX__botones">
              <button type="button" className="lp-preguntaX__no" onClick={irALista}>
                No
              </button>
              <button
                type="button"
                className="lp-preguntaX__si"
                autoFocus
                onClick={() => {
                  window.open(enX, '_blank', 'noopener')
                  irALista()
                }}
              >
                Sí, compartir en X
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
