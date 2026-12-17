export interface Category {
  slug: string;
  name: string;
  description: string;
}

export interface Author {
  slug: string;
  name: string;
  role: string;
}

export interface ArticleImage {
  /** URL de la imagen. Si falta, se dibuja un placeholder de marca. */
  src?: string;
  alt: string;
  caption?: string;
  credit?: string;
}

export interface Article {
  slug: string;
  title: string;
  /** Volanta: línea corta sobre el título. */
  kicker?: string;
  /** Bajada / copete. */
  excerpt: string;
  category: string;
  author: string;
  /** Fecha ISO 8601. */
  date: string;
  image: ArticleImage;
  /** Párrafos en HTML simple (p, strong, em, a, blockquote, h2). */
  body: string[];
  tags: string[];
  featured?: boolean;
  breaking?: boolean;
  opinion?: boolean;
  views: number;
  /** Firma a mostrar (notas del panel). Si falta, se usa `author`. */
  byline?: { name: string; role: string };
}
