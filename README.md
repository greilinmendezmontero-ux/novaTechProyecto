# NovaTech Solutions — Sitio web tecnológico (proyecto académico)

Sitio web estático sobre tecnología (hardware, cloud, redes y dispositivos), con un **catálogo dinámico** generado a partir de **XML + XSD + XSLT**, pensado para publicarse en **GitHub Pages**.

## Estructura del proyecto

```
MiproyectoFinal/
├── index.html          → Inicio: hero, propuesta de valor, destacados, aside y CTA
├── about.html          → Nosotros: misión, visión, enfoque, TABLA ACCESIBLE y equipo
├── catalog.html        → Catálogo dinámico (XML → XSLT → HTML) con filtros
├── contact.html        → Formulario con validación HTML5 + JavaScript
├── css/
│   └── styles.css      → Variables :root, Flexbox/Grid, 3 breakpoints, animaciones
├── js/
│   ├── main.js         → Menú móvil accesible, año del footer, animación al hacer scroll
│   ├── catalog.js      → Carga datos.xml + catalogo.xsl y aplica XSLTProcessor
│   └── contact.js      → Validación y retroalimentación del formulario
├── data/
│   ├── datos.xml       → 8 productos/servicios tecnológicos
│   ├── catalogo.xsd    → Esquema que valida datos.xml
│   └── catalogo.xsl    → Transformación XSLT 1.0 (filtra, ordena y genera tarjetas)
├── img/
│   └── favicon.svg     → Logo / favicon
└── .nojekyll           → Indica a GitHub Pages que sirva los archivos tal cual
```

## Checklist de requisitos

| Requisito | Dónde se cumple |
|---|---|
| Mínimo 4 páginas conectadas | `index`, `about`, `catalog`, `contact` (menú + footer + breadcrumb) |
| Etiquetas semánticas | `header`, `nav`, `main`, `section`, `article`, `aside`, `footer` en todas las páginas |
| Tabla accesible | `about.html`: `caption`, `thead`, `tbody`, `tfoot`, `scope="col"/"row"`, `aria-describedby`, `role="region"` |
| Formulario accesible | `contact.html`: `<label for>`, `fieldset/legend`, `aria-required`, `aria-invalid`, `aria-describedby`, `aria-live` |
| CSS externo con variables | `css/styles.css` → bloque `:root` (colores, tipografías, espaciados, bordes, transiciones) |
| Flexbox y Grid | Header/nav/botones (Flex); tarjetas, catálogo, filtros, footer (Grid) |
| 3+ breakpoints | Base móvil, `600px` (tablet), `900px` (laptop), `1200px` (escritorio grande) |
| Transiciones/animaciones | Transiciones suaves de color y borde en botones, tarjetas y enlaces; `fadeIn` en mensajes del formulario y `spin` en el indicador de carga; respeta `prefers-reduced-motion` |
| XML ≥ 6 registros | `data/datos.xml` → 8 productos |
| DTD o XSD | `data/catalogo.xsd` (validado: 0 errores) |
| XSLT que genera el catálogo | `data/catalogo.xsl`, ejecutado en `catalog.html` vía `js/catalog.js` |

## Cómo probarlo en local

> ⚠️ **No abras `catalog.html` con doble clic.** Con `file://` el navegador bloquea `fetch()` y el catálogo no carga (la página muestra un aviso explicándolo). Usa un servidor local:

**Opción A — VS Code:** instala la extensión **Live Server**, clic derecho en `index.html` → *Open with Live Server*.

**Opción B — Python** (desde la carpeta del proyecto):

```bash
python -m http.server 8000
```

Luego abre <http://localhost:8000>.

### Validar el XML contra el XSD

- En línea: <https://www.freeformatter.com/xml-validator-xsd.html> (pega `datos.xml` y `catalogo.xsd`).
- En VS Code: extensión **XML (Red Hat)** — reconoce `xsi:noNamespaceSchemaLocation` y subraya errores.
- Prueba de que funciona: cambia en `datos.xml` una categoría a `"juguetes"` o un precio a `-5` → el validador debe marcar error. Deshaz el cambio después.

### Sobre XSLT en navegadores modernos

`catalog.js` usa el `XSLTProcessor` nativo del navegador. Como algunos navegadores están retirando el soporte nativo de XSLT, el script:

1. Usa el XSLT **nativo** si existe.
2. Si no existe, carga un **polyfill** de XSLT (libxslt compilado a WebAssembly, desde jsDelivr).
3. Si ambos fallan, muestra el catálogo con un **respaldo en JavaScript** que lee el mismo XML.

La insignia **“Motor: …”** encima del catálogo indica qué método se usó. Para el video, lo ideal es que diga *“XSLTProcessor nativo”* (Firefox lo admite; si tu Chrome/Edge muestra otro motor, graba esa parte en Firefox).

## Publicar en GitHub Pages (paso a paso)

1. Crea una cuenta en <https://github.com> (si no tienes) e inicia sesión.
2. Botón **New repository** → nombre, por ejemplo `novatech-web` → **Public** → *Create repository* (sin README, ya lo tienes).
3. En una terminal, dentro de la carpeta del proyecto:

   ```bash
   git init
   git add .
   git commit -m "Sitio NovaTech: 4 páginas + catálogo XML/XSD/XSLT"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/novatech-web.git
   git push -u origin main
   ```

   (Alternativa sin terminal: en el repositorio vacío, *uploading an existing file* y arrastra **todo el contenido** de la carpeta, manteniendo las subcarpetas.)
4. En el repositorio: **Settings → Pages**.
5. En *Build and deployment*: **Source = Deploy from a branch**, **Branch = `main`**, carpeta **`/ (root)`** → *Save*.
6. Espera 1–3 minutos (pestaña **Actions** muestra el despliegue en verde). La URL será:
   `https://TU-USUARIO.github.io/novatech-web/`

### Verificación en el enlace publicado

- [ ] Las 4 páginas abren desde el menú y desde el footer (sin errores 404).
- [ ] `catalog.html` muestra “Mostrando 8 de 8 productos” y los filtros funcionan.
- [ ] `…/data/datos.xml`, `…/data/catalogo.xsd` y `…/data/catalogo.xsl` abren en el navegador.
- [ ] El formulario muestra errores al enviarlo vacío y un mensaje de éxito al completarlo.
- [ ] En móvil (o con F12 → modo dispositivo) aparece el menú hamburguesa.
- [ ] F12 → **Console**: sin errores en rojo.
- [ ] Probado en una ventana de **incógnito**.

**Errores típicos:** los nombres de archivo en GitHub distinguen mayúsculas (`Catalog.html` ≠ `catalog.html`); todas las rutas del proyecto son relativas, así que no las cambies por rutas que empiecen con `/` ni con `C:\`.

## Envío real del formulario (opcional)

GitHub Pages no ejecuta código de servidor, así que el envío se **simula** (validación completa + mensaje de éxito con número de seguimiento). Si quieres recibir los mensajes por correo, crea un formulario gratuito en <https://formspree.io>, pon su URL en el atributo `action` del `<form>` de `contact.html` y, en `js/contact.js`, sustituye el `setTimeout` de la simulación por un `fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })`.

## Personalización antes de entregar

- En `about.html`, sección *Equipo*: cambia “Autor del proyecto” por tu nombre y las iniciales del avatar.
- En el footer de cada página puedes añadir tu nombre, curso y universidad.
