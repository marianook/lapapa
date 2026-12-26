/** Configuración general del sitio. Completar con los datos reales. */
export const site = {
  name: 'La Papa Noticias',
  shortName: 'La Papa',
  tagline: 'Noticias de Tucumán',
  description:
    'La Papa Noticias: la actualidad política, económica y social de Tucumán, al instante.',
  url: 'https://www.lapapa.com.ar',
  locale: 'es_AR',
  city: 'San Miguel de Tucumán',
  email: 'redaccion@lapapa.com.ar',
  whatsapp: 'https://api.whatsapp.com/send/?phone=3814574800&text&type=phone_number&app_absent=0',
  social: [
    { name: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/lapapa.tuc' },
    { name: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/lapapa.tuc/' },
    { name: 'X', icon: 'x', url: 'https://x.com/LapapaDiario' },
    { name: 'WhatsApp', icon: 'whatsapp', url: 'https://api.whatsapp.com/send/?phone=3814574800&text&type=phone_number&app_absent=0' },
  ],
} as const;

/**
 * Foto liviana para compartir (WhatsApp descarta las de más de ~600 KB).
 * Cloudflare la achica al vuelo a un JPG de 1200×630 (el tamaño de la tarjeta grande). Las fotos del panel se piden
 * por panel.lapapa.com.ar, que es de la misma zona y Cloudflare acepta como origen.
 */
export function fotoParaCompartir(src: string): string {
  const original = new URL(src, site.url).href
    .replace('https://lapapa-panel.lapapa-noticias.workers.dev/', 'https://panel.lapapa.com.ar/')
    .replace('https://lapapa-noticias.lapapa-noticias.workers.dev/', `${site.url}/`);
  return `${site.url}/cdn-cgi/image/width=1200,height=630,fit=cover,quality=80,format=jpeg/${original}`;
}
