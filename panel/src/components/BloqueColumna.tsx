'use client'
import { useFormFields, useRowLabel } from '@payloadcms/ui'
import React from 'react'

const NOMBRES: Record<string, { nombre: string; icono: string; aviso?: string }> = {
  'aviso-caja': { nombre: 'Publicidad · Lateral arriba', icono: '📣', aviso: '2' },
  'aviso-vertical': { nombre: 'Publicidad · Lateral vertical', icono: '📣', aviso: '3' },
  masLeido: { nombre: 'Lo más leído', icono: '🔥' },
  dolar: { nombre: 'Cotizaciones del dólar', icono: '💵' },
  html: { nombre: 'Código HTML / YouTube', icono: '</>' },
}

/** Título de cada fila: «Lugar 1 · Lo más leído». */
export function BloqueColumna() {
  const { data, rowNumber } = useRowLabel<{ tipo?: string; titulo?: string }>()
  const b = data?.tipo ? NOMBRES[data.tipo] : null
  return (
    <span>
      Lugar {(rowNumber ?? 0) + 1} · {b ? b.nombre : 'Elegí qué mostrar'}
      {data?.tipo === 'html' && data.titulo ? ` (${data.titulo})` : ''}
    </span>
  )
}

/** Dibujo de cómo queda la columna, al costado del formulario. */
export function PreviaColumna() {
  const tipos = useFormFields(([fields]) =>
    Object.keys(fields)
      .filter((k) => /^bloques\.\d+\.tipo$/.test(k))
      .sort((a, b) => Number(a.split('.')[1]) - Number(b.split('.')[1]))
      .map((k) => fields[k]?.value as string | undefined),
  )
  return (
    <div className="lp-col">
      <p className="lp-col__titulo">Así queda la columna</p>
      {tipos.length === 0 && <p className="lp-col__vacio">Sin bloques: la columna queda vacía.</p>}
      <ol>
        {tipos.map((t, i) => {
          const b = t ? NOMBRES[t] : null
          const fijo = i === tipos.length - 1 && b?.aviso
          return (
            <li key={i} className={`lp-col__bloque ${b?.aviso ? 'is-aviso' : ''} ${t === 'aviso-vertical' ? 'is-alto' : ''}`}>
              <span className="lp-col__n">{i + 1}</span>
              <span className="lp-col__icono" aria-hidden="true">{b?.icono ?? '?'}</span>
              <span>
                {b?.nombre ?? 'Sin elegir'}
                {fijo && <small>Queda fijo al bajar</small>}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="lp-col__nota">Los avisos de cada lugar se cargan en Publicidad › Publicidades.</p>
    </div>
  )
}
