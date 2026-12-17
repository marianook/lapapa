import type { PayloadRequest } from 'payload'

/**
 * Le avisa a Vercel que vuelva a armar el sitio (Deploy Hook del proyecto del sitio).
 * Se llama al publicar, modificar algo publicado o eliminar una nota.
 * Si no hay Deploy Hook configurado, no hace nada.
 */
export async function avisarAlSitio(req: PayloadRequest, motivo: string): Promise<void> {
  const url = process.env.SITIO_DEPLOY_HOOK_URL
  if (!url) return
  try {
    const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000) })
    req.payload.logger.info(`Sitio: actualización pedida (${motivo}) → ${r.status}`)
  } catch (e) {
    req.payload.logger.error(`Sitio: no se pudo pedir la actualización (${motivo}): ${(e as Error).message}`)
  }
}
