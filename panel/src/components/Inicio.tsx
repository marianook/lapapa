import type { ServerProps } from 'payload'
import React from 'react'

const TZ = 'America/Argentina/Tucuman'
const hora = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ }).replace('.', '') : ''

type NotaFila = { id: number | string; titulo?: string; updatedAt?: string; fechaPublicacion?: string; _status?: string; seccion?: { nombre?: string } | null; firma?: string | null; autor?: { nombre?: string } | number | string | null }

function Lista({ titulo, notas, vacio, verTodas }: { titulo: string; notas: NotaFila[]; vacio: string; verTodas?: string }) {
  return (
    <section className="lp-inicio__lista">
      <div className="lp-inicio__lista-head">
        <h2>{titulo}</h2>
        {verTodas && <a href={verTodas}>Ver todas</a>}
      </div>
      {notas.length === 0 ? (
        <p className="lp-inicio__vacio">{vacio}</p>
      ) : (
        <ul>
          {notas.map((n) => (
            <li key={n.id}>
              <a href={`/admin/collections/notas/${n.id}`}>
                <span className="lp-inicio__titulo">{n.titulo || 'Sin título'}</span>
                <span className="lp-inicio__meta">
                  {[n.seccion?.nombre, n.firma || (typeof n.autor === 'object' ? n.autor?.nombre : null), hora(n._status === 'published' ? n.fechaPublicacion : n.updatedAt)].filter(Boolean).join(' · ')}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const SITIO = (process.env.NEXT_PUBLIC_SITIO_URL || '').replace(/\/$/, '')

type NotaTarjeta = NotaFila & {
  numero?: number; slug?: string; volanta?: string | null; destacada?: boolean | null; ultimoMomento?: boolean | null; enRevision?: boolean | null
  foto?: { url?: string | null; thumbnailURL?: string | null; alt?: string | null } | number | string | null
}

/** Notas recientes como tarjetas con foto, al estilo del panel anterior. */
function Tarjetas({ notas, filtro }: { notas: NotaTarjeta[]; filtro: string }) {
  const filtros = [
    { v: 'todas', t: 'Todas' },
    { v: 'publicadas', t: 'Publicadas' },
    { v: 'destacadas', t: 'Destacadas en portada' },
    { v: 'borradores', t: 'Borradores' },
  ]
  return (
    <section className="lp-tarjetas" id="ultimas">
      <div className="lp-tarjetas__head">
        <h2>Últimas noticias cargadas</h2>
        <nav aria-label="Filtrar notas">
          {filtros.map((f) => (
            <a key={f.v} href={`/admin?notas=${f.v}#ultimas`} className={filtro === f.v ? 'is-activo' : ''} aria-current={filtro === f.v ? 'true' : undefined}>{f.t}</a>
          ))}
        </nav>
      </div>
      {notas.length === 0 ? (
        <p className="lp-inicio__vacio">No hay notas para mostrar con este filtro.</p>
      ) : (
        <ul>
          {notas.map((n) => {
            const foto = typeof n.foto === 'object' && n.foto ? n.foto.thumbnailURL || n.foto.url : null
            const publicada = n._status === 'published'
            const autor = n.firma || (typeof n.autor === 'object' ? n.autor?.nombre : null)
            const enSitio = SITIO && publicada && n.numero && n.slug ? `${SITIO}/nota/${n.numero}/${n.slug}` : null
            return (
              <li key={n.id} className="lp-tarjeta">
                <a className="lp-tarjeta__foto" href={`/admin/collections/notas/${n.id}`} tabIndex={-1} aria-hidden="true">
                  {foto ? <img src={foto} alt="" loading="lazy" /> : <span>Sin foto</span>}
                </a>
                <div className="lp-tarjeta__cuerpo">
                  <div className="lp-tarjeta__barra">
                    <span className="lp-tarjeta__seccion">{n.seccion?.nombre || 'Sin sección'}</span>
                    <span className="lp-tarjeta__hora">{hora(publicada ? n.fechaPublicacion : n.updatedAt)}</span>
                  </div>
                  <h3><a href={`/admin/collections/notas/${n.id}`}>{n.titulo || 'Sin título'}</a></h3>
                  <p className="lp-tarjeta__meta">
                    <span className={`lp-tarjeta__estado ${publicada ? 'is-publicada' : n.enRevision ? 'is-revision' : 'is-borrador'}`}>
                      {publicada ? 'Publicada' : n.enRevision ? 'Esperando revisión' : 'Borrador'}
                    </span>
                    {n.destacada && <span className="lp-tarjeta__marca">★ Destacada</span>}
                    {n.ultimoMomento && <span className="lp-tarjeta__marca is-urgente">Último momento</span>}
                    {autor && <span>Cargada por {autor}</span>}
                  </p>
                  <div className="lp-tarjeta__acciones">
                    <a className="lp-tarjeta__btn is-principal" href={`/admin/collections/notas/${n.id}`}>Editar</a>
                    <a className="lp-tarjeta__btn" href={`/vista-previa/${n.id}`} target="_blank" rel="noopener">Vista previa</a>
                    {enSitio && <a className="lp-tarjeta__btn" href={enSitio} target="_blank" rel="noopener">Ver en el sitio ↗</a>}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <a className="lp-tarjetas__todas" href="/admin/collections/notas">Ver todas las notas →</a>
    </section>
  )
}

/** Pantalla de inicio del panel, pensada para el día a día de la redacción. */
export async function Inicio({ payload, user, searchParams }: ServerProps) {
  if (!user) return null
  const u = user as unknown as { id: number | string; nombre?: string; rol?: string }
  const editor = u.rol === 'admin' || u.rol === 'editor'
  const base = { user, overrideAccess: false, depth: 1 } as const

  const inicioDelDia = new Date(new Date().toLocaleString('en-US', { timeZone: TZ }))
  inicioDelDia.setHours(0, 0, 0, 0)

  const filtros = ['todas', 'publicadas', 'destacadas', 'borradores']
  const pedido = String((searchParams as Record<string, unknown> | undefined)?.notas ?? 'todas')
  const filtro = filtros.includes(pedido) ? pedido : 'todas'
  const dondeTarjetas =
    filtro === 'publicadas' ? { _status: { equals: 'published' } } :
    filtro === 'destacadas' ? { and: [{ _status: { equals: 'published' } }, { destacada: { equals: true } }] } :
    filtro === 'borradores' ? { _status: { equals: 'draft' } } : undefined

  const [publicadasHoy, borradores, enRevision, ultimas, misBorradores, avisos] = await Promise.all([
    payload.count({ collection: 'notas', where: { and: [{ _status: { equals: 'published' } }, { fechaPublicacion: { greater_than_equal: inicioDelDia.toISOString() } }] }, user, overrideAccess: false }),
    payload.count({ collection: 'notas', where: { _status: { equals: 'draft' } }, user, overrideAccess: false }),
    payload.find({ ...base, collection: 'notas', draft: true, where: { and: [{ _status: { equals: 'draft' } }, { enRevision: { equals: true } }] }, sort: '-updatedAt', limit: 8 }),
    payload.find({ ...base, collection: 'notas', draft: true, ...(dondeTarjetas ? { where: dondeTarjetas as never } : {}), sort: '-updatedAt', limit: 12 }),
    payload.find({ ...base, collection: 'notas', draft: true, where: { and: [{ _status: { equals: 'draft' } }, { autor: { equals: u.id } }] }, sort: '-updatedAt', limit: 6 }),
    editor ? payload.count({ collection: 'publicidades', where: { activa: { equals: true } }, user, overrideAccess: false }) : Promise.resolve({ totalDocs: 0 }),
  ])

  const nombre = (u.nombre || '').split(' ')[0]
  const hoy = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ })

  return (
    <div className="lp-inicio">
      <header className="lp-inicio__head">
        <div>
          <p className="lp-inicio__fecha">{hoy.charAt(0).toUpperCase() + hoy.slice(1)}</p>
          <h1>{nombre ? `Hola, ${nombre}` : 'Hola'}</h1>
        </div>
        <a className="lp-inicio__escribir" href="/admin/collections/notas/create">
          <span aria-hidden="true">＋</span> Escribir una nota
        </a>
      </header>

      <div className="lp-inicio__stats">
        <a href="/admin/collections/notas?where[_status][equals]=published"><strong>{publicadasHoy.totalDocs}</strong><span>publicadas hoy</span></a>
        <a href="/admin/collections/notas?where[enRevision][equals]=true" className={enRevision.totalDocs ? 'lp-alerta' : ''}><strong>{enRevision.totalDocs}</strong><span>esperando revisión</span></a>
        <a href="/admin/collections/notas?where[_status][equals]=draft"><strong>{borradores.totalDocs}</strong><span>borradores</span></a>
        {editor && <a href="/admin/collections/publicidades"><strong>{avisos.totalDocs}</strong><span>avisos activos</span></a>}
      </div>

      <div className="lp-inicio__grid">
        {editor ? (
          <Lista titulo="Esperando revisión" notas={enRevision.docs as NotaFila[]} vacio="No hay notas pendientes. Cuando un periodista envíe una a revisión, aparece acá." verTodas="/admin/collections/notas?where[enRevision][equals]=true" />
        ) : (
          <Lista titulo="Mis borradores" notas={misBorradores.docs as NotaFila[]} vacio="No tenés borradores. Tocá «Escribir una nota» para empezar." />
        )}
      </div>

      <Tarjetas notas={ultimas.docs as NotaTarjeta[]} filtro={filtro} />

      <nav className="lp-inicio__atajos" aria-label="Accesos directos">
        {editor && <a href="/admin/globals/portada">Temas del día</a>}
        {editor && <a href="/admin/collections/publicidades/create">Cargar una publicidad</a>}
        {editor && <a href="/admin/globals/columna">Columna derecha</a>}
        <a href="/admin/collections/media">Fotos</a>
        {process.env.NEXT_PUBLIC_SITIO_URL && <a href={process.env.NEXT_PUBLIC_SITIO_URL} target="_blank" rel="noopener">Ver el sitio ↗</a>}
      </nav>
    </div>
  )
}
