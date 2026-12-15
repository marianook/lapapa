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
  whatsapp: '',
  // TODO: reemplazar por las cuentas oficiales
  social: [
    { name: 'Instagram', icon: 'instagram', url: '#' },
    { name: 'Facebook', icon: 'facebook', url: '#' },
    { name: 'X', icon: 'x', url: '#' },
    { name: 'YouTube', icon: 'youtube', url: '#' },
    { name: 'TikTok', icon: 'tiktok', url: '#' },
  ],
} as const;
