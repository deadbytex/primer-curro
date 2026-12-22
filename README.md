# PrimerCurro

**Tu asistente en español para conseguir tu primer empleo en el sector IT.**

PrimerCurro está pensado para gente que **nunca ha trabajado** o tiene muy poca experiencia y quiere entrar en tecnología: desarrollo web, QA, soporte, datos, DevOps, ciberseguridad, ERP… Sube tu CV, cuéntale tu situación, enséñale las ofertas que te interesan (aunque sean una foto) y recibe un plan claro, paso a paso, sin humo.

> Proyecto pedido por Luis: «que sea experto en conseguir empleo, especialmente el primero, pa gente que nunca ha trabajado, para juniors del sector IT, que suban su CV y ahí les vayas orientando, y que les permita subir fotos de las ofertas o de lo que necesiten».

---

## Qué hace

- **Landing clara y responsive** con el nombre PrimerCurro, en español y con una paleta propia (verde petróleo y ámbar sobre papel crema).
- **Diagnóstico de CV** (PDF, DOCX o TXT). Se lee en tu navegador y genera:
  - puntos fuertes,
  - lo que falta (ordenado por prioridad) y lo que sobra o resta,
  - orientación a un puesto junior concreto,
  - un borrador de perfil profesional y ejemplos de redacción antes/después,
  - una puntuación orientativa con su desglose.
- **Chat con un asistente «experto en primer empleo IT»**: por dónde empezar, qué perfiles junior existen, cómo mejorar el CV, qué proyectos hacer, cómo buscar y aplicar, cómo preparar entrevistas y pruebas técnicas, cómo responder a ofertas, qué pedir de sueldo sin experiencia, qué hacer cuando no te llaman. Recuerda el CV y la última oferta de la conversación.
- **Ofertas y mensajes por foto**: sube una imagen (JPG, PNG, WEBP, BMP, GIF) de una oferta, de un chat de reclutador o de cualquier documento. La app extrae el texto con OCR en el navegador y comenta la oferta: encaje con tu CV, qué destacar, qué preguntar, puntos a aclarar, y redacta un mensaje al reclutador y una carta breve. También puedes pegar el texto de la oferta.
- **Itinerario por etapas** (CV, portfolio, búsqueda, candidaturas, entrevista, oferta y primer día) con casillas y progreso guardado en el navegador.
- **Historial local de conversaciones** con opción de borrar una, todo el historial o todos los datos.
- **Todo en español** y **sin registro**.

## Cómo se usa

No hay que instalar ni compilar nada. Elige una de estas formas:

1. **Abrir directamente** `index.html` en un navegador moderno (Chrome, Edge, Firefox o Safari). El chat, el itinerario, el análisis de CV en texto y el análisis de ofertas pegadas funcionan así. Para leer PDF e imágenes con las librerías locales hace falta servirlas por HTTP (o tener conexión para usar el CDN).
2. **Servidor local** (recomendado):

   ```bash
   # desde la carpeta del proyecto
   python3 -m http.server 8080
   # abre http://localhost:8080
   ```

   o con Node.js: `npx serve .`
3. **Publicarla en GitHub Pages** (gratis): en el repositorio, *Settings → Pages → Deploy from a branch → `main` / root*. La app es estática, así que funciona tal cual.

### Primeros pasos dentro de la app

1. Entra en **Mi CV** y sube tu currículum o pulsa **«Probar con un CV de ejemplo»**.
2. Revisa el diagnóstico y aplica las mejoras que quieras. La pestaña **Texto extraído** permite corregir el texto si el PDF se leyó regular.
3. Ve al **Asistente** y pregunta lo que quieras, o sube una **foto de una oferta** con el botón de la cámara.
4. En **Ofertas** también puedes subir imágenes, pegar el texto de una oferta o probar con la oferta de ejemplo.
5. Marca tus avances en **Itinerario**.

En `ejemplos/` hay material de prueba listo para usar: `cv-ejemplo.txt`, `cv-ejemplo.pdf`, `oferta-ejemplo.txt` y `oferta-ejemplo.png` (una captura de oferta para probar el OCR).

## Modo demo y modo IA

PrimerCurro funciona **siempre** en modo demo, sin clave y sin coste:

- El diagnóstico del CV, el análisis de ofertas, la lectura de archivos y el chat usan el **motor local** (reglas, plantillas expertas y detección de habilidades). Las respuestas se adaptan al CV y a la oferta que tengas cargados.
- En la interfaz aparece una etiqueta que indica si estás en **Modo demo**, **IA activada** (con tu clave configurada) o **sin conexión**.

Opcionalmente puedes conectar una IA generativa:

1. Abre **Ajustes → Motor de respuestas** y elige **«Usar mi clave de IA»**.
2. Elige el proveedor:
   - **OpenAI o compatible** (OpenAI, OpenRouter, Groq, Together, Ollama…). Puedes cambiar la URL base.
   - **Google Gemini**.
   - **Anthropic Claude**.
3. Escribe tu **clave de API** y el **identificador del modelo** (por ejemplo `gpt-4o-mini`, `gemini-2.0-flash` o el modelo que te indique tu proveedor).
4. Pulsa **Probar conexión** y luego **Guardar ajustes**.

Notas importantes:

- La clave se guarda **solo en el almacenamiento local de este navegador** y se envía únicamente a la API del proveedor que elijas. PrimerCurro no tiene servidor ni base de datos. No uses equipos compartidos.
- Al usar la IA, el texto de tu CV, tus mensajes y la oferta analizada se envían al proveedor para generar la respuesta. El proveedor puede cobrarte según sus tarifas.
- Algunos proveedores no permiten llamadas directas desde el navegador (CORS). Si falla la conexión, revisa su documentación o usa un proveedor compatible que sí lo permita.
- Si la IA falla (clave inválida, límite, sin conexión…), PrimerCurro te lo dice y **responde en modo demo** para que nunca te quedes sin ayuda.
- El análisis local del CV y de las ofertas se muestra siempre; el análisis con IA es un extra que se añade encima.

## Privacidad y datos

- Todo se guarda en `localStorage` de tu navegador: CV, conversaciones, itinerario, oferta de la conversación y ajustes.
- La lectura de PDF (PDF.js), DOCX (Mammoth.js) y OCR (Tesseract.js con el modelo español) ocurre **en tu navegador**. Tus archivos no se suben a ningún servidor.
- Puedes borrar conversaciones o todos tus datos desde **Ajustes → Tus datos y privacidad**.

## Avisos y límites

- PrimerCurro da **orientación general**. No sustituye a un orientador laboral ni a un asesor legal.
- No inventa datos del usuario, ni experiencia, ni cifras concretas de sueldo, ni plazos legales. Los borradores usan corchetes (`[tu nombre]`, `[disponibilidad]`…) para que los rellenes con datos reales.
- La puntuación del CV y el porcentaje de encaje de una oferta son guías para priorizar, no notas oficiales.
- El OCR no es perfecto: si una foto se lee mal, corrige el texto en la caja editable y vuelve a analizar, o pega el texto a mano.
- Comprueba siempre el convenio colectivo, el contrato y las fuentes oficiales antes de tomar decisiones.

## Estructura del proyecto

```text
index.html                  Portada (landing) y aplicación
css/styles.css              Estilos (paleta propia, responsive)
js/utils.js                 Utilidades (normalizar texto, buscar términos, escapar HTML…)
js/data.js                  Catálogo de habilidades, perfiles junior, itinerario y ejemplos
js/cv.js                    Análisis local de CV
js/offer.js                 Análisis local de ofertas, encaje y borradores de mensajes
js/engine.js                Motor local del chat (intenciones y respuestas expertas)
js/ai.js                    Cliente opcional de IA (OpenAI compatible, Gemini, Anthropic)
js/files.js                 Lectura de PDF, DOCX, texto e imágenes (OCR) en el navegador
js/markdown.js              Renderizador markdown seguro
js/store.js                 Estado en localStorage (CV, chats, itinerario, ajustes)
js/app.js                   Interfaz y eventos
vendor/                     Librerías locales (PDF.js, Mammoth, Tesseract y fuentes)
scripts/descargar-librerias.sh   Descarga o repara vendor/
ejemplos/                   CV y oferta de ejemplo en texto
.github/workflows/vendor.yml     Rellena vendor/ automáticamente en GitHub
THIRD_PARTY_NOTICES.md      Librerías y licencias
```

### Librerías locales (`vendor/`)

La app intenta cargar primero las librerías de `vendor/` (funciona sin conexión) y, si no están, las pide a un CDN. La acción de GitHub incluida descarga `vendor/` en cada push a `main`; si clonas el repositorio y faltan archivos, ejecuta:

```bash
bash scripts/descargar-librerias.sh
```

Incluye PDF.js 3.11.174 (Apache-2.0), Mammoth.js 1.8.0 (BSD-2-Clause), Tesseract.js 5.1.1 y su núcleo (Apache-2.0), el modelo `spa` de tessdata_fast (Apache-2.0) y las fuentes Fraunces y Manrope (SIL OFL 1.1). Detalles en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Desarrollo

No hay dependencias de npm ni paso de compilación. Para revisar la sintaxis de los scripts:

```bash
for f in js/*.js; do node --check "$f"; done
```

Para probar la app: sirve la carpeta con `python3 -m http.server 8080` y abre `http://localhost:8080`.

## Licencia

Código propio bajo licencia MIT (ver [LICENSE](LICENSE)). Las librerías de terceros mantienen sus licencias.
