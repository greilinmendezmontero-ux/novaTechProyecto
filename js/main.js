/* ==========================================================================
   main.js — Comportamiento común a todas las páginas
   - Marca que JavaScript está activo (quita la clase .no-js)
   - Menú hamburguesa accesible (aria-expanded, cierre con Escape)
   - Año actual en el pie de página
   ========================================================================== */
(function () {
  'use strict';

  // 1. JavaScript disponible: el CSS puede usar el menú desplegable
  document.documentElement.classList.remove('no-js');

  // 2. Menú de navegación móvil
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('main-nav');

  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      nav.classList.toggle('is-open', open);
    };

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Cerrar con la tecla Escape y devolver el foco al botón
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    // Cerrar al cambiar a escritorio para no dejar el estado "abierto"
    window.matchMedia('(min-width: 900px)').addEventListener('change', (mq) => {
      if (mq.matches) setOpen(false);
    });
  }

  // 3. Año dinámico en el footer
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
})();
