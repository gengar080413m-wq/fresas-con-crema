/* ==========================================================================
   Destinos de enlaces · ÚNICO lugar donde se conectan pedidos, WhatsApp,
   contacto, etc. Cada enlace del HTML declara su intención con data-link.

   Mientras un destino valga null, el enlace queda como placeholder:
   href="#", aria-disabled="true" y el clic no hace saltar la página.

   Ejemplos (NO activos; completar cuando la marca los confirme):
     pedido:   'https://wa.me/<número>?text=' + encodeURIComponent('Hola, quiero hacer un pedido'),
     contacto: 'mailto:<correo>',
   ========================================================================== */
window.FCC_LINKS = {
  productos: null,            // Hero · «Descubrir productos»
  pedido: null,               // Hero, Cierre y Footer · «Hacer un pedido»
  contacto: null,             // Navegación «Hablemos» y Footer «Contacto»
  'sabores-disponibles': null // Sabores · «Consultar sabores disponibles»
};
