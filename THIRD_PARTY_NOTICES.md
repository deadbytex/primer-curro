# Librerías y recursos de terceros

PrimerCurro usa las siguientes librerías de código abierto, cargadas en el navegador.
Las copias locales (carpeta `vendor/`) se descargan con `bash scripts/descargar-librerias.sh`
y las actualiza la acción de GitHub `.github/workflows/vendor.yml`. Si no están disponibles,
la app intenta cargarlas desde su CDN (unpkg / Google Fonts).

| Recurso | Versión | Licencia | Uso | Origen |
| --- | --- | --- | --- | --- |
| PDF.js (`pdfjs-dist`) | 3.11.174 | Apache-2.0 | Leer el texto de los PDF | https://github.com/mozilla/pdf.js |
| Mammoth.js (`mammoth`) | 1.8.0 | BSD-2-Clause | Leer el texto de los DOCX | https://github.com/mwilliamson/mammoth.js |
| Tesseract.js | 5.1.1 | Apache-2.0 | OCR de imágenes en el navegador | https://github.com/naptha/tesseract.js |
| tesseract.js-core | 5.1.1 | Apache-2.0 | Núcleo WASM de Tesseract.js | https://github.com/naptha/tesseract.js-core |
| tessdata_fast (`spa.traineddata`) | main (2026) | Apache-2.0 | Modelo de idioma español para OCR | https://github.com/tesseract-ocr/tessdata_fast |
| Fraunces (fuente) | v40 | SIL Open Font License 1.1 | Títulos | https://fonts.google.com/specimen/Fraunces |
| Manrope (fuente) | v23 | SIL Open Font License 1.1 | Texto de interfaz | https://fonts.google.com/specimen/Manrope |

El código propio de PrimerCurro se publica bajo licencia MIT (ver `LICENSE`).
El texto completo de cada licencia está en los repositorios de origen.
