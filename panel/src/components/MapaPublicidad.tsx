import type { ServerProps } from 'payload'
import React from 'react'
import { LUGARES } from '../collections/Publicidades'
import { COLUMNA_INICIAL } from '../globals/Columna'

const SITIO = (process.env.NEXT_PUBLIC_SITIO_URL || '').replace(/\/$/, '')

type Aviso = {
  id: number | string
  nombre?: string
  anunciante?: string | null
  ubicaciones?: string[] | null
  tipo?: string | null
  activa?: boolean | null
  desde?: string | null
  hasta?: string | null
  clics?: number | null
  imagen?: { url?: string | null; thumbnailURL?: string | null } | number | string | null
}

type Estado = 'activo' | 'programado' | 'vencido' | 'pausado'
function estado(a: Aviso, ahora: number): Estado {
  if (!a.activa) return 'pausado'
  if (a.hasta && +new Date(a.hasta) <= ahora) return 'vencido'
  if (a.desde && +new Date(a.desde) > ahora) return 'programado'
  return 'activo'
}
const ETIQUETA: Record<Estado, string> = { activo: 'Se está mostrando', programado: 'Programado', vencido: 'Vencido', pausado: 'Pausado' }
const fecha = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: 'America/Argentina/Tucuman' }).replace('.', '') : ''

const lista = (lugar: string) => `/admin/collections/publicidades?where[ubicaciones][in][0]=${lugar}`

/** Recuadro numerado dentro del dibujo de cada página. */
function Lugar({ v, cuantos, className }: { v: string; cuantos: Record<string, number>; className?: string }) {
  const l = LUGARES.find((x) => x.value === v)!
  const n = cuantos[v] ?? 0
  return (
    <a href={`#lugar-${v}`} className={`lp-mapa__lugar ${n ? '' : 'is-vacio'} ${className ?? ''}`} title={`${l.nombre} · ${l.medida}`}>
      <b>{l.numero}</b>
      <span>{n ? `${n} aviso${n > 1 ? 's' : ''}` : 'Vacío'}</span>
    </a>
  )
}

const Nota = () => <i className="lp-mapa__nota" />
const Modulo = ({ t }: { t: string }) => <i className="lp-mapa__leido">{t}</i>

/** Columna derecha tal como está ordenada en «Columna derecha». */
function Lateral({ bloques, cuantos }: { bloques: { tipo?: string | null }[]; cuantos: Record<string, number> }) {
  return (
    <div className="lp-mapa__lateral">
      {bloques.map((b, i) =>
        b.tipo === 'aviso-caja' ? <Lugar key={i} v="caja" cuantos={cuantos} /> :
        b.tipo === 'aviso-vertical' ? <Lugar key={i} v="vertical" cuantos={cuantos} className="lp-mapa__lugar--alto" /> :
        b.tipo === 'masLeido' ? <Modulo key={i} t="Lo más leído" /> :
        b.tipo === 'dolar' ? <Modulo key={i} t="Dólar" /> :
        b.tipo === 'html' ? <Modulo key={i} t="HTML" /> : null,
      )}
    </div>
  )
}

/**
 * Mapa de publicidades: dibujo de la portada, una sección y una nota con cada
 * lugar numerado, y debajo el detalle de qué aviso hay en cada lugar.
 */
export async function MapaPublicidad({ payload, user }: ServerProps) {
  if (!user) return null
  const { docs } = await payload.find({ collection: 'publicidades', depth: 1, limit: 200, sort: '-createdAt', user, overrideAccess: false })
  const avisos = docs as unknown as Aviso[]
  const ahora = Date.now()
  const col = (await payload.findGlobal({ slug: 'columna', depth: 0, user, overrideAccess: false })) as { bloques?: { tipo?: string | null }[]; updatedAt?: string }
  const bloques = col?.updatedAt && Array.isArray(col.bloques) ? col.bloques : COLUMNA_INICIAL
  const cuantos: Record<string, number> = {}
  for (const a of avisos) {
    if (estado(a, ahora) !== 'activo') continue
    for (const u of a.ubicaciones ?? []) cuantos[u] = (cuantos[u] ?? 0) + 1
  }

  return (
    <div className="lp-mapa">
      <div className="lp-mapa__acciones">
        {SITIO && (
          <a className="lp-mapa__btn lp-mapa__btn--rojo" href={`${SITIO}/?lugares`} target="_blank" rel="noopener">
            <strong>Ver lugares en el sitio</strong>
            <span>Abre la web con cada espacio marcado en rojo y su número.</span>
          </a>
        )}
        <a className="lp-mapa__btn" href="/admin/collections/publicidades/create">
          <strong>+ Añadir publicidad</strong>
          <span>Imagen (JPG, PNG, GIF o WebP) o código de Google AdSense.</span>
        </a>
      </div>

      <h2 className="lp-mapa__titulo">Mapa de lugares</h2>
      <p className="lp-mapa__ayuda">
        Cada número es un lugar del sitio. Tocalo para ver qué avisos tiene. La columna derecha se ordena en{' '}
        <a href="/admin/globals/columna">Columna derecha</a>.
      </p>

      <div className="lp-mapa__paginas">
        <figure className="lp-mapa__pagina">
          <figcaption>Portada</figcaption>
          <Lugar v="popup" cuantos={cuantos} className="lp-mapa__lugar--flota" />
          <div className="lp-mapa__barra" />
          <Lugar v="cabecera" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <Lugar v="banner" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <div className="lp-mapa__doble">
            <Lugar v="doble" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
            <Lugar v="doble" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          </div>
          <Lugar v="destacadas-antes" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <div className="lp-mapa__destacada" />
          <Lugar v="destacadas-despues" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <Lugar v="secciones-antes" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <div className="lp-mapa__cuerpo">
            <div className="lp-mapa__grilla">
              <Nota /><Nota /><Lugar v="feed" cuantos={cuantos} />
              <Nota /><Nota /><Nota />
            </div>
            <Lateral bloques={bloques} cuantos={cuantos} />
          </div>
          <div className="lp-mapa__filas lp-mapa__listado">
            <Nota /><Nota />
            <Lugar v="listado" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          </div>
          <Lugar v="pie" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
        </figure>

        <figure className="lp-mapa__pagina">
          <figcaption>Sección</figcaption>
          <div className="lp-mapa__barra" />
          <Lugar v="cabecera" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <div className="lp-mapa__cuerpo">
            <div className="lp-mapa__filas">
              <Nota /><Nota /><Nota />
              <Lugar v="feed" cuantos={cuantos} />
              <Nota /><Nota />
            </div>
            <Lateral bloques={bloques} cuantos={cuantos} />
          </div>
          <Lugar v="pie" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
        </figure>

        <figure className="lp-mapa__pagina">
          <figcaption>Nota</figcaption>
          <div className="lp-mapa__barra" />
          <Lugar v="cabecera" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
          <div className="lp-mapa__cuerpo">
            <div className="lp-mapa__texto">
              <i className="lp-mapa__foto" />
              <Lugar v="nota-arriba" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
              <i className="lp-mapa__linea" /><i className="lp-mapa__linea" /><i className="lp-mapa__linea lp-mapa__linea--corta" />
              <Lugar v="nota" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
            </div>
            <Lateral bloques={bloques} cuantos={cuantos} />
          </div>
          <Lugar v="pie" cuantos={cuantos} className="lp-mapa__lugar--ancho" />
        </figure>
      </div>

      <div className="lp-mapa__detalle">
        {LUGARES.map((l) => {
          const aca = avisos.filter((a) => (a.ubicaciones ?? []).includes(l.value))
          return (
            <section key={l.value} id={`lugar-${l.value}`} className="lp-mapa__item">
              <header>
                <b className="lp-mapa__num">{l.numero}</b>
                <div>
                  <h3>{l.nombre} <small>{l.medida}</small></h3>
                  <p>{l.donde}</p>
                </div>
                {aca.length > 0 && <a href={lista(l.value)}>Ver en la lista</a>}
              </header>
              {aca.length === 0 && (
                <p className="lp-mapa__vacio">Sin avisos. Mientras no haya ninguno, este lugar no aparece en el sitio.</p>
              )}
              <ul>
                  {aca.map((a) => {
                    const e = estado(a, ahora)
                    const img = typeof a.imagen === 'object' && a.imagen ? a.imagen.thumbnailURL || a.imagen.url : null
                    return (
                      <li key={a.id}>
                        <a href={`/admin/collections/publicidades/${a.id}`}>
                          <span className="lp-mapa__mini">{img ? <img src={img} alt="" /> : <code>{a.tipo === 'codigo' ? '</>' : '—'}</code>}</span>
                          <span className="lp-mapa__info">
                            <strong>{a.nombre}</strong>
                            <span className={`lp-mapa__estado is-${e}`}>
                              {ETIQUETA[e]}
                              {e === 'programado' && a.desde ? ` desde el ${fecha(a.desde)}` : ''}
                              {e === 'activo' && a.hasta ? ` hasta el ${fecha(a.hasta)}` : ''}
                              {' · '}{a.clics ?? 0} clics
                            </span>
                          </span>
                        </a>
                      </li>
                    )
                  })}
                  <li>
                    <a className="lp-mapa__agregar" href={`/admin/collections/publicidades/create?lugar=${l.value}`}>
                      <span className="lp-mapa__mas" aria-hidden="true">+</span>
                      <span className="lp-mapa__info">
                        <strong>Agregar aviso acá</strong>
                        <span className="lp-mapa__estado">Se abre con el lugar {l.numero} ya elegido</span>
                      </span>
                    </a>
                  </li>
              </ul>
            </section>
          )
        })}
      </div>

    </div>
  )
}
