/* ==========================================================================
   Fresas con Crema · comportamiento básico (sin dependencias)
   ========================================================================== */
(() => {
  'use strict';

  /* --- Enlaces configurables (ver js/links.js) ---------------------------- */
  const destinos = window.FCC_LINKS || {};
  const esExterno = (url) => /^(https?:)?\/\//i.test(url) && !url.startsWith(location.origin);

  document.querySelectorAll('a[data-link]').forEach((a) => {
    const url = destinos[a.dataset.link];
    if (url) {
      a.href = url;
      a.removeAttribute('aria-disabled');
      if (esExterno(url)) { a.target = '_blank'; a.rel = 'noopener'; }
    } else {
      a.setAttribute('href', '#');
      a.setAttribute('aria-disabled', 'true');
      a.title = 'Próximamente';
    }
  });

  /* --- Cinta: pausar y reanudar (WCAG 2.2.2) ------------------------------
     El botón existe en el HTML con «hidden»: sin JS no aparece (no haría nada).
     Es un <button> nativo: Enter y Espacio funcionan sin código extra.
     La etiqueta cambia con el estado para que el lector de pantalla anuncie
     la acción disponible.                                                    */
  const cinta = document.querySelector('.cinta');
  const control = cinta?.querySelector('.cinta__control');
  if (control) {
    control.hidden = false;
    control.addEventListener('click', () => {
      const pausada = cinta.classList.toggle('is-paused');
      control.setAttribute('aria-label', pausada ? 'Reanudar la cinta' : 'Pausar la cinta');
    });
  }

  // Placeholders: evitan el salto al inicio de la página.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[aria-disabled="true"]');
    if (a) e.preventDefault();
  });
})();
