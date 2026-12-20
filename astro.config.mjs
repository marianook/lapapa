// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://www.lapapa.com.ar',
  trailingSlash: 'ignore',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Tucumán pasó a llamarse Locales
  redirects: { '/seccion/tucuman': '/seccion/locales' },
});
