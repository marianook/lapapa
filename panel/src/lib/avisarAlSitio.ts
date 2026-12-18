import type { PayloadRequest } from 'payload'

/**
 * Le avisa al sitio que se vuelva a armar (Deploy Hook de Vercel y/o Cloudflare).
 * SITIO_DEPLOY_HOOK_URL admite una o varias direcciones separadas por coma.
 * Se llama al publicar, modificar algo publicado o eliminar una nota.
 * Si no hay Deploy Hook configurado, no hace nada.
 */
export async function avisarAlSitio(req: PayloadRequest, motivo: string): Promise<void> {
  const urls = (process.env.SITIO_DEPLOY_HOOK_URL || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean)
  await Promise.all(
    urls.map(async (url) => {
      let destino = url
      try {
        destino = new URL(url).hostname
        const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000) })
        req.payload.logger.info(`Sitio (${destino}): actualización pedida (${motivo}) → ${r.status}`)
      } catch (e) {
        req.payload.logger.error(
          `Sitio (${destino}): no se pudo pedir la actualización (${motivo}): ${(e as Error).message}`,
        )
      }
    }),
  )
}
