/**
 * Valores iniciales del dólar y el clima, tomados al compilar el sitio.
 * El navegador los vuelve a pedir al abrir la página y cada 5 minutos;
 * si alguna fuente no responde, se usan estos (o se oculta el dato).
 */
import { CLIMA_URL, DOLAR_URL, parseClima, parseDolares, type Clima, type Cotizacion } from './live-format';

async function getJson(url: string, intentos = 3): Promise<unknown> {
  for (let i = 0; i < intentos; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.ok) return await res.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 800 * (i + 1)));
  }
  return null;
}

const [dolarJson, climaJson] = await Promise.all([getJson(DOLAR_URL), getJson(CLIMA_URL)]);

export const dolaresIniciales: Cotizacion[] = parseDolares(dolarJson);
export const climaInicial: Clima | null = parseClima(climaJson);
