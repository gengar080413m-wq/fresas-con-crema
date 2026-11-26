# GSAP servido localmente

| | |
|---|---|
| Versión | 3.15.1 (carpeta `3.15.1/`) |
| Archivos | `gsap.min.js`, `ScrollTrigger.min.js` |
| Origen | Paquete oficial `gsap@3.15.1` del registro de npm (`npm pack`, integridad verificada por npm) |
| Verificación | Idénticos byte a byte a `cdn.jsdelivr.net/npm/gsap@3.15.1/dist/` (SHA-256 `3D1BEA37…` y `B5BB3606…`) |
| Licencia | GSAP Standard "no charge" license: https://gsap.com/standard-license (cabecera dentro de cada archivo) |

**Por qué local y no por CDN:** misma conexión que la página (sin DNS ni TLS extra) y funciona sin conexión a terceros. GSAP **no** está en `package.json`: no hay una segunda copia en `node_modules`.

**Actualizar:**

```powershell
npm pack gsap@<versión> --pack-destination $env:TEMP
```

Extrae `dist/gsap.min.js` y `dist/ScrollTrigger.min.js` en `vendor/gsap/<versión>/` y cambia las dos rutas en `index.html`.
