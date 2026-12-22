'use client'
/**
 * Al crear una publicidad desde el botón «+ Agregar aviso acá» del mapa, la
 * dirección trae ?lugar=… y este campo invisible deja ese lugar ya elegido en
 * «Dónde aparece».
 */
import { useField, useFormInitializing } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'

export function LugarDesdeEnlace() {
  const lugar = useSearchParams().get('lugar')
  const iniciando = useFormInitializing()
  const { value, setValue } = useField<string[] | null>({ path: 'ubicaciones' })
  const hecho = useRef(false)
  useEffect(() => {
    // Una sola vez, cuando el formulario ya terminó de armarse
    if (hecho.current || iniciando || !lugar) return
    hecho.current = true
    if (!value || value.length === 0) setValue([lugar])
  }, [iniciando, lugar, value, setValue])
  return null
}
