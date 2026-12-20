/**
 * Secciones del sitio. Lo usan el sitio (src/lib/news.ts), el archivo de notas
 * viejas (worker/) y los importadores (scripts/), así una nota cae siempre en
 * la misma sección.
 */

/** Menú del sitio: fijo, en este orden. */
export const MENU = [
  { slug: 'locales', name: 'Locales', description: 'Lo que pasa en San Miguel de Tucumán y en toda la provincia.' },
  { slug: 'politica', name: 'Política', description: 'Gobierno, Legislatura, municipios y elecciones.' },
  { slug: 'nacionales', name: 'Nacionales', description: 'Las noticias del país que importan en Tucumán.' },
  { slug: 'internacional', name: 'Internacional', description: 'Lo que pasa en el mundo, contado desde Tucumán.' },
  { slug: 'policiales', name: 'Policiales', description: 'Seguridad, justicia y hechos policiales.' },
  { slug: 'actualidad', name: 'Actualidad', description: 'La agenda del día, al instante.' },
  { slug: 'deportes', name: 'Deportes', description: 'Fútbol, rugby, básquet y el deporte tucumano.' },
  { slug: 'opinion', name: 'Opinión', description: 'Columnas y colaboraciones de autores invitados.' },
];

/**
 * Secciones de lapapa.com.ar (Netfan) que no están en el menú nuevo:
 * cada una pasa a la sección del menú más parecida.
 */
export const EQUIVALENTES = {
  tucuman: 'locales',
  tucumn: 'locales',
  seguridad: 'policiales',
  'futbol-internacional': 'deportes',
  economia: 'nacionales',
  economa: 'nacionales',
  cultura: 'actualidad',
  espectaculos: 'actualidad',
  espectculos: 'actualidad',
  cine: 'actualidad',
  gente: 'actualidad',
  gastronomia: 'actualidad',
  educacion: 'locales',
  educacin: 'locales',
  comunidad: 'locales',
  'actividad-comunitaria': 'locales',
  'compromiso-social': 'locales',
  ecologia: 'locales',
  // Opinión es solo para columnas nuevas cargadas desde el panel
  opinion: 'actualidad',
};

const EN_MENU = new Set(MENU.map((c) => c.slug));

/** Sección del menú para un slug cualquiera (las desconocidas van a Actualidad). */
export function normalizar(slug) {
  const s = EQUIVALENTES[slug] ?? slug;
  return EN_MENU.has(s) ? s : 'actualidad';
}

export function nombreDeSeccion(slug) {
  return MENU.find((c) => c.slug === slug)?.name ?? 'Actualidad';
}

/*
 * «Internacional» no existe en Netfan: las notas de Actualidad o Nacionales
 * cuyo título habla de otro país (y no de la Argentina ni de Tucumán) pasan ahí.
 */
const MUNDO = /\b(China|chin[oa]s?|Estados Unidos|EE\.? ?UU|Washington|Trump|Brasil|Lula|R[ií]o de Janeiro|S[aã]o Paulo|Chile|Boric|Kast|Uruguay|Paraguay|Bolivia|Per[uú]|Venezuela|Maduro|Colombia|M[eé]xico|Ecuador|Cuba|Espa[ñn]a|Madrid|Francia|Par[ií]s|Italia|Roma|Vaticano|Alemania|Reino Unido|Londres|Rusia|Putin|Ucrania|Zelenski|Israel|Gaza|Ir[aá]n|Jap[oó]n|India|Corea|Europa|europe[oa]s?|Uni[oó]n Europea|ONU|OTAN|G20|terremoto|tsunami|hurac[aá]n|mundial(?!ista)|internacional(?:es)?)\b/i;
const MUNDO_BAJADA = /\b(estadounidense|brasileñ[oa]|chilen[oa]|español[a]?|frances[a]?|italian[oa]|británic[oa]|rus[oa]|chin[oa]|mundial|del mundo)\b/i;
const LOCAL = /\b(Argentin[ao]s?|la Argentina|Milei|Caputo|Bullrich|Kicillof|Cristina|Macri|Massa|Francos|Sturzenegger|Tucum[aá]n|tucuman[oa]s?|Jaldo|Chahla|Congreso|Diputados|Senado|Naci[oó]n|riesgo pa[ií]s|d[oó]lar|AFA|Selecci[oó]n|Malvinas)\b/i;

/** Sección del menú para una nota importada de lapapa.com.ar. */
export function seccionDeNota({ category, title, excerpt = '' }) {
  const slug = normalizar(category);
  if (slug === 'actualidad' || slug === 'nacionales') {
    const titulo = title.replace(/turistas argentinos/i, '');
    const mundo = MUNDO.test(title) || MUNDO_BAJADA.test(excerpt);
    if (mundo && !LOCAL.test(titulo)) return 'internacional';
  }
  return slug;
}
