/**
 * Datos en vivo (dólar y clima): fuentes, nombres y formatos.
 * Lo usan tanto la compilación (valores iniciales) como el navegador (actualización).
 */

export const DOLAR_URL = 'https://dolarapi.com/v1/dolares';
// San Miguel de Tucumán
export const CLIMA_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-26.8083&longitude=-65.2176&current=temperature_2m,weather_code,is_day,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=America%2FArgentina%2FTucuman';

export interface Cotizacion { casa: string; nombre: string; compra: number | null; venta: number | null; fecha: string; }
export interface DiaClima { fecha: string; code: number; max: number; min: number; lluvia: number | null; }
export interface Clima { temp: number; code: number; isDay: boolean; fecha: string; humedad: number | null; dias: DiaClima[]; }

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
  const d = json?.daily ?? {};
  const dias: DiaClima[] = Array.isArray(d.time)
    ? d.time.map((fecha: string, i: number) => ({
        fecha,
        code: Number(d.weather_code?.[i] ?? 0),
        max: Number(d.temperature_2m_max?.[i]),
        min: Number(d.temperature_2m_min?.[i]),
        lluvia: typeof d.precipitation_probability_max?.[i] === 'number' ? d.precipitation_probability_max[i] : null,
      })).filter((x: DiaClima) => Number.isFinite(x.max) && Number.isFinite(x.min))
    : [];
  return {
    temp: c.temperature_2m,
    code: Number(c.weather_code ?? 0),
    isDay: c.is_day !== 0,
    fecha: String(c.time ?? ''),
    humedad: typeof c.relative_humidity_2m === 'number' ? c.relative_humidity_2m : null,
    dias,
  };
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

const TZ = 'America/Argentina/Tucuman';
const diaClave = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ });

/** Cuándo se actualizó: «hoy, 18:05», «ayer, 18:05» o «sáb 19/12, 18:05». */
export function cuando(iso: string, ahora = new Date()): string {
  const d = new Date(iso);
  if (isNaN(+d)) return '';
  const h = hora(iso);
  const k = diaClave(d);
  if (k === diaClave(ahora)) return `hoy, ${h}`;
  if (k === diaClave(new Date(+ahora - 86_400_000))) return `ayer, ${h}`;
  const sem = d.toLocaleDateString('es-AR', { weekday: 'short', timeZone: TZ }).replace('.', '');
  const [, m, dd] = k.split('-');
  return `${sem} ${Number(dd)}/${Number(m)}, ${h}`;
}

/** Nombre del día de un pronóstico («2026-12-21» → «Lunes»). */
export function nombreDia(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00-03:00`);
  if (isNaN(+d)) return '';
  const n = d.toLocaleDateString('es-AR', { weekday: 'long', timeZone: TZ });
  return n.charAt(0).toUpperCase() + n.slice(1);
}

/** Código del tiempo (WMO) → texto e ícono. */
export function estadoClima(code: number, isDay = true): { texto: string; icono: string } {
  if (code === 0) return { texto: 'Despejado', icono: isDay ? 'sun' : 'moon' };
  if (code <= 2) return { texto: 'Nubes intermitentes', icono: isDay ? 'partly' : 'moon' };
  if (code === 3) return { texto: 'Nublado', icono: 'cloud' };
  if (code === 45 || code === 48) return { texto: 'Niebla', icono: 'fog' };
  if (code >= 51 && code <= 57) return { texto: 'Llovizna', icono: 'rain' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { texto: 'Lluvia', icono: 'rain' };
  if (code >= 71 && code <= 77) return { texto: 'Nieve', icono: 'snow' };
  if (code >= 95) return { texto: 'Tormentas eléctricas', icono: 'storm' };
  return { texto: 'Nublado', icono: 'cloud' };
}
