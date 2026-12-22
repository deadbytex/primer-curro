#!/usr/bin/env bash
# Descarga las librerías que usa PrimerCurro dentro de vendor/.
# La app funciona sin este paso si hay internet (carga las librerías desde CDN),
# pero con vendor/ completo funciona también sin conexión.
# Uso: bash scripts/descargar-librerias.sh
set -euo pipefail

cd "$(dirname "$0")/.."

PDF_VERSION="3.11.174"
MAMMOTH_VERSION="1.8.0"
TESSERACT_VERSION="5.1.1"
TESSERACT_CORE_VERSION="5.1.1"

mkdir -p vendor/pdf vendor/mammoth vendor/tesseract/core vendor/tesseract/lang vendor/fonts

descargar() {
  local url="$1" destino="$2"
  if [ -s "$destino" ]; then
    echo "  ya existe  $destino"
    return
  fi
  echo "  descargando $destino"
  curl -fsSL --retry 3 -o "$destino.tmp" "$url"
  mv "$destino.tmp" "$destino"
}

echo "PDF.js (Apache-2.0)"
descargar "https://unpkg.com/pdfjs-dist@${PDF_VERSION}/build/pdf.min.js" "vendor/pdf/pdf.min.js"
descargar "https://unpkg.com/pdfjs-dist@${PDF_VERSION}/build/pdf.worker.min.js" "vendor/pdf/pdf.worker.min.js"

echo "Mammoth.js para DOCX (BSD-2-Clause)"
descargar "https://unpkg.com/mammoth@${MAMMOTH_VERSION}/mammoth.browser.min.js" "vendor/mammoth/mammoth.browser.min.js"

echo "Tesseract.js para OCR (Apache-2.0)"
descargar "https://unpkg.com/tesseract.js@${TESSERACT_VERSION}/dist/tesseract.min.js" "vendor/tesseract/tesseract.min.js"
descargar "https://unpkg.com/tesseract.js@${TESSERACT_VERSION}/dist/worker.min.js" "vendor/tesseract/worker.min.js"
for f in tesseract-core-lstm.wasm.js tesseract-core-simd-lstm.wasm.js tesseract-core-lstm.wasm tesseract-core-simd-lstm.wasm; do
  descargar "https://unpkg.com/tesseract.js-core@${TESSERACT_CORE_VERSION}/${f}" "vendor/tesseract/core/${f}"
done
# Modelo de español (tessdata_fast, Apache-2.0)
descargar "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/spa.traineddata" "vendor/tesseract/lang/spa.traineddata"

echo "Fuentes (SIL Open Font License 1.1)"
descargar "https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeA.woff2" "vendor/fonts/fraunces-latin.woff2"
descargar "https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSg.woff2" "vendor/fonts/manrope-latin.woff2"

echo "Listo. Librerías locales en vendor/."
du -sh vendor
