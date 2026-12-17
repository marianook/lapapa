'use client'
import { useFormFields } from '@payloadcms/ui'
import React from 'react'

/** Cuenta los caracteres del título y avisa si Google lo va a cortar. */
export function ContadorTitulo() {
  const titulo = useFormFields(([fields]) => (fields?.titulo?.value as string) ?? '')
  const n = titulo.length
  const estado = n === 0 ? '' : n <= 70 ? 'ok' : n <= 110 ? 'largo' : 'muy-largo'
  const texto =
    n === 0
      ? 'Ideal: hasta 70 caracteres, así Google lo muestra completo.'
      : n <= 70
        ? `${n} caracteres · Largo ideal para Google.`
        : n <= 110
          ? `${n} caracteres · Google puede cortarlo; si podés, acortalo.`
          : `${n} caracteres · Muy largo: Google lo va a cortar.`
  return <p className={`lp-contador lp-contador--${estado}`}>{texto}</p>
}
