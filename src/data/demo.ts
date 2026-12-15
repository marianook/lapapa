/**
 * CONTENIDO DE DEMOSTRACIÓN.
 * Estos textos son ficticios y sirven solo para maquetar el nuevo diseño.
 * Se reemplazan por las notas reales cuando se conecte el CMS (ver src/lib/news.ts).
 */
import type { Article, Author, Category } from '../lib/types';

export const categories: Category[] = [
  { slug: 'politica', name: 'Política', description: 'Gobierno, Legislatura, municipios y elecciones en Tucumán.' },
  { slug: 'economia', name: 'Economía', description: 'Producción, empleo, precios y el bolsillo de los tucumanos.' },
  { slug: 'sociedad', name: 'Sociedad', description: 'Educación, salud, ciudad y la vida cotidiana en la provincia.' },
  { slug: 'policiales', name: 'Policiales', description: 'Seguridad, justicia y hechos policiales.' },
  { slug: 'deportes', name: 'Deportes', description: 'Fútbol, rugby, básquet y el deporte tucumano.' },
  { slug: 'cultura', name: 'Cultura', description: 'Agenda, espectáculos, música y arte local.' },
  { slug: 'opinion', name: 'Opinión', description: 'Columnas y análisis de la actualidad.' },
];

export const authors: Author[] = [
  { slug: 'redaccion', name: 'Redacción La Papa', role: 'Redacción' },
  { slug: 'lucia-ferreyra', name: 'Lucía Ferreyra', role: 'Política' },
  { slug: 'martin-gramajo', name: 'Martín Gramajo', role: 'Economía' },
  { slug: 'sofia-paz', name: 'Sofía Paz', role: 'Sociedad' },
  { slug: 'diego-albornoz', name: 'Diego Albornoz', role: 'Deportes' },
  { slug: 'carolina-juarez', name: 'Carolina Juárez', role: 'Cultura' },
  { slug: 'ramiro-costilla', name: 'Ramiro Costilla', role: 'Columnista' },
  { slug: 'ana-medina', name: 'Ana Medina', role: 'Columnista' },
];

// Las fechas de demo se calculan respecto del momento de compilación.
const NOW = Date.now();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const generic: Record<string, string[]> = {
  politica: [
    'Según pudo saber <strong>La Papa</strong>, la iniciativa fue analizada durante la última semana en reuniones de comisión, donde los distintos bloques acercaron observaciones y pedidos de modificación.',
    'Desde el oficialismo sostienen que la medida apunta a ordenar la gestión y mejorar la transparencia. La oposición, en cambio, reclamó más tiempo de debate y la participación de los intendentes del interior.',
    '<h2>Qué puede pasar ahora</h2>',
    'El tratamiento en el recinto podría darse en la próxima sesión ordinaria. En los pasillos de la Legislatura anticipan una votación ajustada y no descartan cambios de último momento.',
  ],
  economia: [
    'Los datos fueron relevados por cámaras empresarias y consultoras locales, que coinciden en que el escenario muestra señales mixtas para los próximos meses.',
    'Comerciantes del microcentro de San Miguel de Tucumán señalaron que el movimiento mejoró en las últimas semanas, aunque los márgenes siguen ajustados por los costos fijos.',
    '<h2>El impacto en el bolsillo</h2>',
    'Especialistas recomiendan comparar precios, aprovechar promociones bancarias y planificar las compras grandes con anticipación.',
  ],
  sociedad: [
    'Vecinos de la zona consultados por <strong>La Papa</strong> valoraron la iniciativa, aunque pidieron que se sostenga en el tiempo y llegue también a los barrios más alejados.',
    'Desde el área responsable indicaron que la información actualizada estará disponible en los canales oficiales y en los centros de atención de cada municipio.',
    '<h2>Cómo acceder</h2>',
    'Los interesados deberán presentar DNI y, en algunos casos, un comprobante de domicilio. La atención es por orden de llegada y sin turno previo.',
  ],
  policiales: [
    'Fuentes de la investigación indicaron que se tomaron declaraciones testimoniales y se secuestraron elementos de interés para la causa.',
    'La fiscalía interviniente ordenó una serie de medidas para esclarecer lo ocurrido y no descarta nuevas detenciones en los próximos días.',
    'Desde la Policía de Tucumán recordaron que ante cualquier situación de emergencia los vecinos pueden comunicarse de manera gratuita al 911.',
  ],
  deportes: [
    'El cuerpo técnico trabajó durante la semana en aspectos tácticos y definirá el equipo titular recién después del último entrenamiento.',
    'Los hinchas agotaron las entradas disponibles en pocas horas y se espera un gran marco de público en el estadio.',
    '<h2>La previa</h2>',
    'El partido será televisado y también podrá seguirse minuto a minuto en <strong>La Papa</strong>.',
  ],
  cultura: [
    'La propuesta reúne a artistas locales y nacionales, y busca consolidarse como una cita obligada del calendario cultural tucumano.',
    'Las entradas pueden adquirirse de manera anticipada en boletería y a través de las plataformas digitales habituales.',
    'Habrá además actividades gratuitas para toda la familia, talleres abiertos y una feria de emprendedores locales.',
  ],
  opinion: [
    'Tucumán atraviesa un momento en el que las decisiones de corto plazo pesan más que cualquier planificación. Y eso tiene costos.',
    'No se trata de una discusión técnica. Es, ante todo, una discusión sobre qué provincia queremos dentro de diez años y quién paga la cuenta mientras tanto.',
    '<blockquote>La política tucumana tiene una oportunidad: dejar de administrar la urgencia y empezar a construir consensos.</blockquote>',
    'Quizás el primer paso sea el más simple: decir con claridad qué se quiere hacer, cuánto cuesta y en qué plazos. Los tucumanos sabrán valorarlo.',
  ],
};

type Seed = Omit<Article, 'body' | 'image' | 'tags' | 'views'> &
  Partial<Pick<Article, 'body' | 'tags' | 'views'>> & { alt?: string; caption?: string };

const seeds: Seed[] = [
  {
    slug: 'legislatura-aprueba-presupuesto-2027',
    title: 'La Legislatura aprobó el Presupuesto 2027 tras una sesión maratónica',
    kicker: 'Sesión especial',
    excerpt: 'Con votos del oficialismo y aliados, el proyecto obtuvo media sanción luego de más de diez horas de debate. Prevé mayor inversión en obra pública y salud.',
    category: 'politica', author: 'lucia-ferreyra', date: ago(35), featured: true,
    caption: 'El recinto de la Legislatura de Tucumán durante la sesión.',
    tags: ['Legislatura', 'Presupuesto 2027', 'Gobierno provincial'], views: 18432,
  },
  {
    slug: 'ola-de-calor-tucuman-alerta-amarilla',
    title: 'Ola de calor: rige alerta amarilla y se esperan 40 grados en el llano',
    kicker: 'Clima',
    excerpt: 'El Servicio Meteorológico emitió un aviso por temperaturas extremas. Recomiendan hidratarse y evitar la exposición al sol entre las 11 y las 17.',
    category: 'sociedad', author: 'sofia-paz', date: ago(12), breaking: true, featured: true,
    tags: ['Clima', 'Alerta', 'Salud'], views: 22311,
  },
  {
    slug: 'zafra-2026-cierre-record-produccion',
    title: 'Zafra 2026: los ingenios cierran la temporada con producción récord de azúcar',
    kicker: 'Industria azucarera',
    excerpt: 'Las estimaciones del sector marcan la mejor cosecha de la última década. El desafío ahora es el precio interno y la exportación.',
    category: 'economia', author: 'martin-gramajo', date: ago(80), featured: true,
    tags: ['Zafra', 'Azúcar', 'Producción'], views: 9876,
  },
  {
    slug: 'atletico-tucuman-refuerzos-pretemporada',
    title: 'Atlético Tucumán confirmó tres refuerzos y arranca la pretemporada',
    kicker: 'Fútbol',
    excerpt: 'El Decano suma un arquero, un volante central y un delantero. El plantel viaja la semana próxima a Tafí del Valle.',
    category: 'deportes', author: 'diego-albornoz', date: ago(55), featured: true,
    tags: ['Atlético Tucumán', 'Mercado de pases'], views: 15420,
  },
  {
    slug: 'boleto-colectivo-nueva-tarifa-enero',
    title: 'Colectivos: el boleto tendrá una nueva tarifa desde enero',
    kicker: 'Transporte',
    excerpt: 'El Concejo Deliberante analizó el pedido de las empresas. Se mantendrán el boleto estudiantil gratuito y la tarifa social.',
    category: 'sociedad', author: 'redaccion', date: ago(95), breaking: true,
    tags: ['Transporte', 'Colectivos', 'Concejo Deliberante'], views: 20112,
  },
  {
    slug: 'intendentes-reclaman-fondos-coparticipacion',
    title: 'Intendentes del interior reclaman una actualización de la coparticipación',
    kicker: 'Municipios',
    excerpt: 'Jefes municipales de distintos espacios firmaron un documento conjunto y pidieron una reunión urgente con el Ejecutivo.',
    category: 'politica', author: 'lucia-ferreyra', date: ago(140),
    tags: ['Intendentes', 'Coparticipación'], views: 6311,
  },
  {
    slug: 'elecciones-2027-cronograma-junta-electoral',
    title: 'Elecciones 2027: la Junta Electoral dio a conocer el cronograma',
    kicker: 'Elecciones',
    excerpt: 'Los partidos tendrán plazo hasta marzo para presentar alianzas. El padrón provisorio podrá consultarse online.',
    category: 'politica', author: 'redaccion', date: ago(260),
    tags: ['Elecciones 2027', 'Junta Electoral'], views: 7420,
  },
  {
    slug: 'concejo-deliberante-ordenanza-arbolado',
    title: 'El Concejo aprobó una ordenanza para proteger el arbolado urbano',
    kicker: 'Capital',
    excerpt: 'La norma establece sanciones para podas no autorizadas y crea un registro digital de especies en la ciudad.',
    category: 'politica', author: 'sofia-paz', date: ago(410),
    tags: ['Concejo Deliberante', 'Ambiente'], views: 3120,
  },
  {
    slug: 'limon-tucumano-exportaciones-europa',
    title: 'El limón tucumano gana terreno en Europa y crecen las exportaciones',
    kicker: 'Citricultura',
    excerpt: 'Los envíos al Viejo Continente subieron respecto del año pasado. Productores destacan la calidad y la apertura de nuevos mercados.',
    category: 'economia', author: 'martin-gramajo', date: ago(200),
    tags: ['Limón', 'Exportaciones'], views: 5230,
  },
  {
    slug: 'comercio-ventas-fin-de-ano-expectativas',
    title: 'Fiestas: qué esperan los comerciantes para las ventas de fin de año',
    kicker: 'Consumo',
    excerpt: 'Las cámaras proyectan un leve repunte impulsado por las cuotas sin interés y las promociones bancarias.',
    category: 'economia', author: 'martin-gramajo', date: ago(320),
    tags: ['Comercio', 'Consumo', 'Fiestas'], views: 4410,
  },
  {
    slug: 'aguinaldo-estatales-fecha-de-pago',
    title: 'Aguinaldo: confirman la fecha de pago para los estatales provinciales',
    kicker: 'Bolsillo',
    excerpt: 'El medio aguinaldo se acreditará antes de Navidad junto con los haberes de diciembre, informó el Ministerio de Economía.',
    category: 'economia', author: 'redaccion', date: ago(70), breaking: true,
    tags: ['Aguinaldo', 'Estatales'], views: 26890,
  },
  {
    slug: 'nuevo-hospital-zona-sur-inauguracion',
    title: 'Inauguran un centro de salud en la zona sur de la capital',
    kicker: 'Salud',
    excerpt: 'El edificio cuenta con guardia, consultorios externos y un laboratorio. Atenderá a más de 30.000 vecinos.',
    category: 'sociedad', author: 'sofia-paz', date: ago(380),
    tags: ['Salud', 'Obra pública'], views: 5900,
  },
  {
    slug: 'unt-inscripciones-2027-carreras',
    title: 'UNT: abrieron las inscripciones 2027 y hay nuevas carreras',
    kicker: 'Educación',
    excerpt: 'La Universidad Nacional de Tucumán habilitó el trámite online. Cómo inscribirse paso a paso.',
    category: 'sociedad', author: 'redaccion', date: ago(520),
    tags: ['UNT', 'Educación'], views: 8800,
  },
  {
    slug: 'parque-9-de-julio-puesta-en-valor',
    title: 'El Parque 9 de Julio suma nuevas luminarias y senderos renovados',
    kicker: 'Ciudad',
    excerpt: 'La obra incluyó bicisendas, juegos inclusivos y un nuevo sistema de riego en el pulmón verde de la ciudad.',
    category: 'sociedad', author: 'sofia-paz', date: ago(700),
    tags: ['Parque 9 de Julio', 'Ciudad'], views: 4210,
  },
  {
    slug: 'operativo-seguridad-fiestas-policia',
    title: 'La Policía lanzó un operativo especial de seguridad para las fiestas',
    kicker: 'Seguridad',
    excerpt: 'Habrá más efectivos en zonas comerciales, controles vehiculares y patrullajes en los barrios.',
    category: 'policiales', author: 'redaccion', date: ago(150),
    tags: ['Seguridad', 'Policía'], views: 6100,
  },
  {
    slug: 'detenidos-robo-comercio-yerba-buena',
    title: 'Detuvieron a dos sospechosos por una seguidilla de robos en Yerba Buena',
    kicker: 'Investigación',
    excerpt: 'La causa avanzó gracias al análisis de cámaras de seguridad. Se recuperaron parte de los elementos robados.',
    category: 'policiales', author: 'redaccion', date: ago(290),
    tags: ['Yerba Buena', 'Robos'], views: 7350,
  },
  {
    slug: 'accidente-ruta-38-controles',
    title: 'Ruta 38: refuerzan los controles tras una serie de accidentes',
    kicker: 'Seguridad vial',
    excerpt: 'Seguridad Vial instalará nuevos puestos de control y radares en los tramos más conflictivos.',
    category: 'policiales', author: 'redaccion', date: ago(610),
    tags: ['Seguridad vial', 'Ruta 38'], views: 3890,
  },
  {
    slug: 'san-martin-tucuman-clasico-fecha',
    title: 'San Martín de Tucumán ya tiene rival y fecha para el debut',
    kicker: 'Fútbol',
    excerpt: 'El Santo conoció el fixture de la próxima temporada y se ilusiona con un arranque de local.',
    category: 'deportes', author: 'diego-albornoz', date: ago(180),
    tags: ['San Martín de Tucumán', 'Fixture'], views: 12100,
  },
  {
    slug: 'rugby-tucuman-campeon-regional',
    title: 'Rugby: Tucumán se quedó con el título regional juvenil',
    kicker: 'Rugby',
    excerpt: 'La selección tucumana venció en la final y volvió a demostrar por qué es semillero de Los Pumas.',
    category: 'deportes', author: 'diego-albornoz', date: ago(450),
    tags: ['Rugby', 'Juveniles'], views: 3300,
  },
  {
    slug: 'maraton-nocturna-inscripciones',
    title: 'Maratón nocturna: abren las inscripciones para la edición de verano',
    kicker: 'Atletismo',
    excerpt: 'Habrá circuitos de 5 y 10 kilómetros con largada y llegada en la plaza Independencia.',
    category: 'deportes', author: 'redaccion', date: ago(800),
    tags: ['Atletismo', 'Running'], views: 2100,
  },
  {
    slug: 'festival-tafi-del-valle-grilla',
    title: 'Festival en Tafí del Valle: se conoció la grilla completa',
    kicker: 'Música',
    excerpt: 'Folclore, rock y artistas emergentes compartirán escenario durante tres noches en los Valles Calchaquíes.',
    category: 'cultura', author: 'carolina-juarez', date: ago(240),
    tags: ['Festivales', 'Tafí del Valle', 'Música'], views: 6650,
  },
  {
    slug: 'teatro-san-martin-temporada-verano',
    title: 'El Teatro San Martín presenta su temporada de verano',
    kicker: 'Agenda',
    excerpt: 'Comedias, conciertos y funciones infantiles con precios populares durante enero y febrero.',
    category: 'cultura', author: 'carolina-juarez', date: ago(560),
    tags: ['Teatro', 'Agenda'], views: 2950,
  },
  {
    slug: 'casa-historica-muestra-independencia',
    title: 'La Casa Histórica inaugura una muestra interactiva sobre 1816',
    kicker: 'Patrimonio',
    excerpt: 'La propuesta combina realidad aumentada y documentos originales para acercar la historia a las nuevas generaciones.',
    category: 'cultura', author: 'carolina-juarez', date: ago(900),
    tags: ['Casa Histórica', 'Museos'], views: 3780,
  },
  {
    slug: 'opinion-tucuman-necesita-consensos',
    title: 'Tucumán necesita consensos, no solo mayorías',
    excerpt: 'Aprobar leyes con lo justo puede ser una victoria de corto plazo. Construir acuerdos duraderos es otra cosa.',
    category: 'opinion', author: 'ramiro-costilla', date: ago(300), opinion: true,
    tags: ['Opinión', 'Política'], views: 4100,
  },
  {
    slug: 'opinion-el-interior-tambien-existe',
    title: 'El interior también existe',
    excerpt: 'Las decisiones se toman en la capital, pero sus consecuencias se sienten con más fuerza en los pueblos.',
    category: 'opinion', author: 'ana-medina', date: ago(620), opinion: true,
    tags: ['Opinión', 'Interior'], views: 2700,
  },
  {
    slug: 'opinion-la-economia-de-la-zafra',
    title: 'La zafra récord y la pregunta incómoda',
    excerpt: '¿Quién se queda con los beneficios de una buena cosecha? La respuesta dice mucho de nuestro modelo productivo.',
    category: 'opinion', author: 'ramiro-costilla', date: ago(1300), opinion: true,
    tags: ['Opinión', 'Zafra'], views: 1980,
  },
];

export const articles: Article[] = seeds.map(({ alt, caption, ...s }) => ({
  ...s,
  image: { alt: alt ?? s.title, caption },
  tags: s.tags ?? [],
  views: s.views ?? 1000,
  body: s.body ?? generic[s.category] ?? generic.sociedad,
}));
