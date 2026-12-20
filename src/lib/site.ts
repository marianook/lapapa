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
