'use client'
import { useTheme } from '@payloadcms/ui'
import React, { useEffect } from 'react'

const CLAVE = 'lapapa-panel-tema'

/** Botón luna/sol como en el sitio. El panel arranca en claro hasta que se elija otro. */
export function TemaToggle() {
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    try {
      const elegido = localStorage.getItem(CLAVE)
      if (elegido === 'dark' || elegido === 'light') {
        if (elegido !== theme) setTheme(elegido)
      } else if (theme !== 'light') {
        setTheme('light')
      }
    } catch {}
    // solo al cargar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cambiar = () => {
    const nuevo = theme === 'dark' ? 'light' : 'dark'
    setTheme(nuevo)
    try { localStorage.setItem(CLAVE, nuevo) } catch {}
  }

  const oscuro = theme === 'dark'
  return (
    <button type="button" className="lp-tema" onClick={cambiar} aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={oscuro ? 'Modo claro' : 'Modo oscuro'}>
      {oscuro ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
      )}
    </button>
  )
}
