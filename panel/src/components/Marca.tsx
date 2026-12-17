import React from 'react'

/** Logo grande (pantalla de ingreso). */
export function Logo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/lapapa-main.svg" alt="La Papa Noticias" width={130} height={116} style={{ height: 'auto' }} />
      <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase', opacity: 0.6 }}>
        Panel de la redacción
      </span>
    </div>
  )
}

/** Ícono chico (barra lateral). */
export function Icono() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/lapapa-icon.svg" alt="La Papa" width={22} height={32} style={{ height: 32, width: 'auto' }} />
}
