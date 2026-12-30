/**
 * Visor de PDF dentro de la nota: las páginas se dibujan en el texto (con pdf.js),
 * así se ven igual en la computadora y en el celular. El recuadro del archivo
 * queda arriba, como encabezado, con el botón para abrirlo completo.
 *
 * El PDF se pide por /documentos/… (el sitio lo trae del panel) para leerlo
 * desde la misma dirección del sitio.
 */

/** Dirección del PDF en el sitio, o null si no es un archivo del panel. */
function direccionLocal(href: string): string | null {
  try {
    const u = new URL(href, location.href);
    const m = /^\/(?:api\/archivos\/file|documentos)\/([^/]+\.pdf)$/i.exec(u.pathname);
    return m ? `/documentos/${m[1]}` : null;
  } catch {
    return null;
  }
}

type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.min.mjs');
let cargando: Promise<Pdfjs> | null = null;

function pdfjs(): Promise<Pdfjs> {
  cargando ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return cargando;
}

async function mostrar(enlace: HTMLAnchorElement, src: string) {
  const figura = document.createElement('figure');
  figura.className = 'insert insert--pdf';
  const paginas = document.createElement('div');
  paginas.className = 'pdf-paginas';
  paginas.innerHTML = '<p class="pdf-estado">Cargando documento…</p>';
  enlace.replaceWith(figura);
  figura.append(enlace, paginas);

  try {
    const lib = await pdfjs();
    const doc = await lib.getDocument({ url: src }).promise;
    paginas.innerHTML = '';
    const escala = Math.min(2, window.devicePixelRatio || 1);
    // Cada página se dibuja cuando está por aparecer en pantalla
    const dibujar = new IntersectionObserver((es) => es.forEach(async (e) => {
      if (!e.isIntersecting) return;
      dibujar.unobserve(e.target);
      const lienzo = e.target as HTMLCanvasElement;
      const pagina = await doc.getPage(Number(lienzo.dataset.pagina));
      const ancho = paginas.clientWidth || 700;
      const vista = pagina.getViewport({ scale: 1 });
      const v = pagina.getViewport({ scale: (ancho / vista.width) * escala });
      lienzo.width = v.width;
      lienzo.height = v.height;
      await pagina.render({ canvas: lienzo, canvasContext: lienzo.getContext('2d')!, viewport: v }).promise;
      lienzo.classList.add('is-listo');
    }), { root: paginas, rootMargin: '600px 0px' });

    for (let i = 1; i <= doc.numPages; i++) {
      const pagina = await doc.getPage(i);
      const vista = pagina.getViewport({ scale: 1 });
      const lienzo = document.createElement('canvas');
      lienzo.dataset.pagina = String(i);
      lienzo.style.aspectRatio = `${vista.width} / ${vista.height}`;
      lienzo.setAttribute('aria-label', `Página ${i} de ${doc.numPages}`);
      paginas.append(lienzo);
      dibujar.observe(lienzo);
    }
    if (doc.numPages > 1) {
      const nota = document.createElement('figcaption');
      nota.textContent = `${doc.numPages} páginas · deslizá dentro del recuadro para verlas todas`;
      figura.append(nota);
    }
  } catch {
    // Si no se puede dibujar, queda solo el recuadro con el botón Abrir
    figura.replaceWith(enlace);
  }
}

export function iniciarVisoresPdf() {
  const enlaces = [...document.querySelectorAll<HTMLAnchorElement>('.prose a.insert--archivo')]
    .map((a) => [a, direccionLocal(a.href)] as const)
    .filter((x): x is readonly [HTMLAnchorElement, string] => !!x[1]);
  if (!enlaces.length) return;
  const obs = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    obs.unobserve(e.target);
    const par = enlaces.find(([a]) => a === e.target);
    if (par) mostrar(par[0], par[1]);
  }), { rootMargin: '800px 0px' });
  enlaces.forEach(([a]) => obs.observe(a));
}
