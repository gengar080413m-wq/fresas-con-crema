# Fresas con Crema · landing

Página construida a partir del diseño de Figma «Fresas con Crema · Desktop» (1440 × 3728), en HTML, CSS y JavaScript sin bundler, con GSAP para las animaciones y Playwright para las pruebas.

## Uso

```powershell
npm install          # instala solo @playwright/test (usa tu Google Chrome)
npm run serve        # http://127.0.0.1:4173
npm test             # pruebas en 375, 768, 1280, 1440 y 1920 px
node tools/compare.mjs   # diferencia con Figma por sección (con el servidor activo)
```

## Estructura

| Ruta | Contenido |
|---|---|
| `index.html` | 8 secciones semánticas; cada una indica su capa de Figma (`data-node`) |
| `css/tokens.css` | Paleta, tipografía, unidad `--u`, movimiento |
| `css/base.css` | Reset, foco visible, utilidades |
| `css/components.css` | Botones píldora, flechas ↗, enlace subrayado |
| `css/sections.css` | Composición desktop con medidas de Figma |
| `css/responsive.css` | Propuesta para menos de 1024 px |
| `css/motion.css` | Marquesina, estados iniciales, reduced motion |
| `js/links.js` | **Destinos de los enlaces** (pedido, contacto, WhatsApp…) |
| `js/main.js` | Conexión de enlaces y placeholders |
| `js/animations.js` | GSAP 3.15.1 + ScrollTrigger |
| `assets/` | 3 fotos (PNG original + WebP) y 5 SVG de Figma |
| `reference/` | Captura de Figma a 1440 px para comparar |
| `tests/` | estructura, visual, responsive, motion, a11y |
| `tools/` | servidor estático, conversión a WebP y comparación con Figma |

## Conectar enlaces

Edita `js/links.js`. Cada enlace del HTML tiene `data-link="pedido|contacto|productos|sabores-disponibles"`. Mientras el valor sea `null`, el enlace queda como placeholder (`href="#"`, `aria-disabled`, sin salto de página).

## Decisiones

- **Unidad `--u`.** 1u = 1 px a 1440. Entre 1024 y 1440 px la composición de Figma escala en proporción. El texto pequeño tiene un mínimo legible.
- **Imágenes.** Figma usaba 5 rellenos, pero eran 3 fotos distintas, así que se guardó una sola copia de cada una. WebP: de 4.4 MB a 439 KB. Fuente: 1024 px, por lo que en pantallas 2× el vaso del hero se amplía ligeramente.
- **Fraunces.** El eje `opsz` está fijado al tamaño de Figma en cada titular para conservar el mismo dibujo en móvil.
- **Accesibilidad (WCAG 2.2 AA).** Solo se oscureció el mismo tono donde no se llegaba al mínimo:

  | Dónde | Original | Ajuste | Contraste |
  |---|---|---|---|
  | Relato de Esencia | `#754A3B` | `#674134` | 3.88 → 4.56 |
  | Título e ideas de Esencia | `#C93648` | `#B93242` | 2.65 → 3.02 (texto grande) |
  | Antetítulo y números de Esencia | `#C93648` | `#8B2532` | 2.65 → 4.51 |
  | «Sigue el antojo» sobre la onda | `#C93648` | `#B33040` | 3.81 → 4.58 |

  Las ideas del manifiesto pasan de 23 a 24 px para contar como texto grande.

## Pendiente de la marca

- Destinos de pedido, contacto, WhatsApp y productos.
- Favicon e imagen para compartir (Open Graph): no están en el diseño.
- Fotografías reales: el diseño indica «imágenes de referencia».
