/* ==========================================================================
   catalog.js — Catálogo dinámico: datos.xml + catalogo.xsl → HTML
   Flujo:
     1. Descarga datos.xml y catalogo.xsl con fetch() (rutas RELATIVAS, así
        funciona igual en un servidor local y en GitHub Pages).
     2. Los convierte en documentos XML con DOMParser.
     3. Aplica la transformación XSLT con XSLTProcessor, enviando los filtros
        del formulario como parámetros (setParameter).
     4. Inserta el fragmento HTML resultante en <div id="catalogo">.

   Compatibilidad: algunos navegadores recientes están retirando el soporte
   nativo de XSLT. Por eso:
     a) Se usa XSLTProcessor nativo si existe.
     b) Si no existe, se carga un polyfill (libxslt compilado a WebAssembly).
     c) Si todo falla, se renderiza el mismo XML con JavaScript (respaldo)
        para que el sitio nunca quede vacío. La insignia "Motor" indica qué
        método se usó.
   ========================================================================== */
(function () {
  'use strict';

  const RUTA_XML = 'data/datos.xml';
  const RUTA_XSL = 'data/catalogo.xsl';
  // Polyfill oficial propuesto por el equipo de Chrome (libxslt en WASM)
  const POLYFILL_URL = 'https://cdn.jsdelivr.net/npm/xslt-polyfill/xslt-polyfill.min.js';

  const contenedor = document.getElementById('catalogo');
  const form = document.getElementById('filtros');
  const motorEl = document.getElementById('motor-xslt');
  if (!contenedor || !form) return;

  let xmlDoc = null;
  let xslDoc = null;
  let motor = 'ninguno'; // 'nativo' | 'polyfill' | 'respaldo-js'

  /* ---------- Utilidades ---------- */

  async function cargarXML(url) {
    const resp = await fetch(url, { cache: 'no-cache' });
    if (!resp.ok) throw new Error(`No se pudo cargar ${url} (HTTP ${resp.status})`);
    const texto = await resp.text();
    const doc = new DOMParser().parseFromString(texto, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) {
      throw new Error(`${url} no es un XML bien formado`);
    }
    return doc;
  }

  function cargarScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error('No se pudo cargar el polyfill XSLT'));
      document.head.appendChild(s);
    });
  }

  // Lee los filtros del formulario y normaliza la búsqueda a minúsculas
  function leerFiltros() {
    const datos = new FormData(form);
    return {
      categoria: datos.get('categoria') || 'todas',
      disponibilidad: datos.get('disponibilidad') || 'todas',
      orden: datos.get('orden') || 'nombre',
      busqueda: (datos.get('busqueda') || '').trim().toLowerCase(),
    };
  }

  function mostrarMotor() {
    const textos = {
      nativo: 'Motor: XSLTProcessor nativo',
      polyfill: 'Motor: XSLT (polyfill WASM)',
      'respaldo-js': 'Motor: respaldo JavaScript',
    };
    if (motorEl) motorEl.textContent = textos[motor] || '';
  }

  /* ---------- Detección del motor XSLT ---------- */

  async function prepararMotor() {
    if (typeof window.XSLTProcessor === 'function') {
      motor = 'nativo';
      return;
    }
    try {
      await cargarScript(POLYFILL_URL);
      // Algunos builds del polyfill exponen una promesa de inicialización
      if (window.xsltPolyfillReady && typeof window.xsltPolyfillReady.then === 'function') {
        await window.xsltPolyfillReady;
      }
      if (typeof window.XSLTProcessor === 'function') {
        motor = 'polyfill';
        return;
      }
    } catch (err) {
      console.warn(err.message);
    }
    motor = 'respaldo-js';
  }

  /* ---------- Render con XSLT (método principal) ---------- */

  function renderConXSLT(filtros) {
    const proc = new XSLTProcessor();
    proc.importStylesheet(xslDoc);
    Object.entries(filtros).forEach(([nombre, valor]) => {
      proc.setParameter(null, nombre, valor);
    });
    const fragmento = proc.transformToFragment(xmlDoc, document);
    if (!fragmento || !fragmento.childNodes.length) {
      throw new Error('La transformación XSLT no generó contenido');
    }
    contenedor.replaceChildren(fragmento);
  }

  /* ---------- Render de respaldo (mismo resultado, sin XSLT) ---------- */

  const NOMBRE_CAT = { hardware: 'Hardware', cloud: 'Cloud', redes: 'Redes', dispositivos: 'Dispositivos' };

  function esc(t) {
    const d = document.createElement('div');
    d.textContent = t;
    return d.innerHTML;
  }

  function texto(nodo, selector) {
    const el = nodo.querySelector(selector);
    return el ? el.textContent.trim() : '';
  }

  function renderConJS(f) {
    const raiz = xmlDoc.documentElement;
    const todos = Array.from(raiz.getElementsByTagName('producto'));

    const lista = todos.filter((p) => {
      const estado = p.querySelector('disponibilidad').getAttribute('estado');
      const textoBusqueda = `${texto(p, 'nombre')} ${texto(p, 'marca')} ${texto(p, 'descripcion')}`.toLowerCase();
      return (f.categoria === 'todas' || p.getAttribute('categoria') === f.categoria)
        && (f.disponibilidad === 'todas' || estado === 'en-stock' || estado === 'pocas-unidades')
        && (!f.busqueda || textoBusqueda.includes(f.busqueda));
    });

    const num = (p, sel) => parseFloat(texto(p, sel));
    const ordenes = {
      'precio-asc': (a, b) => num(a, 'precio') - num(b, 'precio'),
      'precio-desc': (a, b) => num(b, 'precio') - num(a, 'precio'),
      calificacion: (a, b) => num(b, 'calificacion') - num(a, 'calificacion'),
      nombre: (a, b) => texto(a, 'nombre').localeCompare(texto(b, 'nombre'), 'es'),
    };
    lista.sort(ordenes[f.orden] || ordenes.nombre);

    const fecha = raiz.getAttribute('actualizado');
    const formatoPrecio = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const tarjetas = lista.map((p) => {
      const id = p.getAttribute('id');
      const cat = p.getAttribute('categoria');
      const disp = p.querySelector('disponibilidad');
      const estado = disp.getAttribute('estado');
      const meses = parseInt(p.querySelector('garantia').getAttribute('meses'), 10);
      const precio = p.querySelector('precio');
      const cal = texto(p, 'calificacion');
      const stockTxt = {
        'en-stock': 'En stock',
        'pocas-unidades': `¡Últimas ${disp.getAttribute('unidades')} unidades!`,
        'bajo-pedido': 'Bajo pedido',
      }[estado] || 'Agotado';
      const specs = Array.from(p.getElementsByTagName('spec')).map((s) =>
        `<div class="specs__row"><dt>${esc(s.getAttribute('nombre'))}</dt><dd>${esc(s.textContent)}</dd></div>`
      ).join('');

      return `
        <li class="catalog-item">
          <article class="product-card product-card--${cat}" aria-labelledby="titulo-${id}">
            <header class="product-card__header">
              <span class="badge badge--${cat}">${NOMBRE_CAT[cat] || esc(cat)}</span>
              ${p.getAttribute('destacado') === 'si' ? '<span class="badge badge--destacado">★ Destacado</span>' : ''}
            </header>
            <h3 class="product-card__title" id="titulo-${id}">${esc(texto(p, 'nombre'))}</h3>
            <p class="product-card__brand">${esc(texto(p, 'marca'))} · Ref. ${id}</p>
            <p class="product-card__desc">${esc(texto(p, 'descripcion'))}</p>
            <dl class="specs">${specs}</dl>
            <footer class="product-card__footer">
              <p class="price"><span class="price__currency">${esc(precio.getAttribute('moneda'))}</span>
                <span class="price__value">${formatoPrecio.format(parseFloat(precio.textContent))}</span>
                ${cat === 'cloud' ? '<span class="price__period">/mes</span>' : ''}</p>
              <p class="rating" aria-label="Calificación ${cal} de 5"><span aria-hidden="true">★</span> ${cal}</p>
              <p class="stock stock--${estado}">${stockTxt}</p>
              <p class="warranty">${meses > 0 ? `Garantía: ${meses} meses` : 'Servicio con soporte 24/7'}</p>
            </footer>
          </article>
        </li>`;
    }).join('');

    contenedor.innerHTML = `
      <div class="catalog-output">
        <p class="catalog-summary">Mostrando <strong>${lista.length}</strong> de ${todos.length} productos
          · Actualizado: <time datetime="${fecha}">${fecha}</time></p>
        ${lista.length
          ? `<ul class="catalog-grid" role="list">${tarjetas}</ul>`
          : '<p class="catalog-empty" role="status">No hay productos que coincidan con los filtros seleccionados.</p>'}
      </div>`;
  }

  /* ---------- Orquestación ---------- */

  function render() {
    const filtros = leerFiltros();
    if (motor === 'nativo' || motor === 'polyfill') {
      try {
        renderConXSLT(filtros);
        return;
      } catch (err) {
        console.warn('Fallo XSLT, usando respaldo JS:', err);
        motor = 'respaldo-js';
        mostrarMotor();
      }
    }
    renderConJS(filtros);
  }

  // Pequeño "debounce" para no transformar en cada tecla
  let temporizador;
  function renderDiferido() {
    clearTimeout(temporizador);
    temporizador = setTimeout(render, 200);
  }

  async function iniciar() {
    try {
      [xmlDoc, xslDoc] = await Promise.all([cargarXML(RUTA_XML), cargarXML(RUTA_XSL)]);
      await prepararMotor();
      mostrarMotor();
      render();
    } catch (err) {
      console.error(err);
      const esArchivoLocal = location.protocol === 'file:';
      contenedor.innerHTML = `
        <div class="catalog-error" role="alert">
          <p><strong>No se pudo cargar el catálogo.</strong></p>
          <p>${esc(err.message)}</p>
          ${esArchivoLocal
            ? '<p>Abriste el archivo con doble clic (file://). Los navegadores bloquean fetch() en ese modo: '
              + 'usa un servidor local (por ejemplo, la extensión Live Server de VS Code o <code>python -m http.server</code>).</p>'
            : ''}
        </div>`;
    }
  }

  // Eventos de los filtros
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => {
    if (e.target.name === 'busqueda') renderDiferido();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  form.addEventListener('reset', () => setTimeout(render, 0));

  iniciar();
})();
