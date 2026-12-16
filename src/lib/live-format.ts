/**
 * Datos en vivo (dólar y clima): fuentes, nombres y formatos.
 * Lo usan tanto la compilación (valores iniciales) como el navegador (actualización).
 */

export const DOLAR_URL = 'https://dolarapi.com/v1/dolares';
// San Miguel de Tucumán
export const CLIMA_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-26.8083&longitude=-65.2176&current=temperature_2m,weather_code,is_day&timezone=America%2FArgentina%2FTucuman';

export interface Cotizacion { casa: string; nombre: string; compra: number | null; venta: number | null; fecha: string; }
export interface Clima { temp: number; code: number; isDay: boolean; fecha: string; }

/** Orden y nombres con los que se muestran las cotizaciones. */
export const CASAS: Record<string, string> = {
  oficial: 'Oficial',
  blue: 'Blue',
  bolsa: 'MEP',
  contadoconliqui: 'CCL',
  tarjeta: 'Tarjeta',
  cripto: 'Cripto',
  mayorista: 'Mayorista',
};

export function parseDolares(json: unknown): Cotizacion[] {
  if (!Array.isArray(json)) return [];
  return Object.keys(CASAS)
    .map((casa) => json.find((d: any) => d?.casa === casa))
    .filter(Boolean)
    .map((d: any) => ({
      casa: d.casa,
      nombre: CASAS[d.casa],
      compra: typeof d.compra === 'number' ? d.compra : null,
      venta: typeof d.venta === 'number' ? d.venta : null,
      fecha: String(d.fechaActualizacion ?? ''),
    }));
}

export function parseClima(json: any): Clima | null {
  const c = json?.current;
  if (!c || typeof c.temperature_2m !== 'number') return null;
  return { temp: c.temperature_2m, code: Number(c.weather_code ?? 0), isDay: c.is_day !== 0, fecha: String(c.time ?? '') };
}

export function pesos(n: number | null): string {
  if (n == null) return '—';
  const entero = Number.isInteger(n);
  return '$' + n.toLocaleString('es-AR', { minimumFractionDigits: entero ? 0 : 2, maximumFractionDigits: entero ? 0 : 2 });
}

export function hora(iso: string): string {
  const d = new Date(iso);
  if (isNaN(+d)) return '';
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Argentina/Tucuman' });
}

/** Código del tiempo (WMO) → texto e ícono. */
export function estadoClima(code: number, isDay = true): { texto: string; icono: string } {
  if (code === 0) return { texto: 'Despejado', icono: isDay ? 'sun' : 'moon' };
  if (code <= 2) return { texto: 'Algo nublado', icono: isDay ? 'partly' : 'moon' };
  if (code === 3) return { texto: 'Nublado', icono: 'cloud' };
  if (code === 45 || code === 48) return { texto: 'Niebla', icono: 'fog' };
  if (code >= 51 && code <= 57) return { texto: 'Llovizna', icono: 'rain' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { texto: 'Lluvia', icono: 'rain' };
  if (code >= 71 && code <= 77) return { texto: 'Nieve', icono: 'snow' };
  if (code >= 95) return { texto: 'Tormenta', icono: 'storm' };
  return { texto: 'Nublado', icono: 'cloud' };
}
