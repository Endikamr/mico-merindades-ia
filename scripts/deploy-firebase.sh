#!/usr/bin/env bash
set -euo pipefail

# Despliegue seguro en Firebase Hosting + Cloud Functions sin tocar moromoney-app
PROJECT_ID="${FIREBASE_PROJECT_ID:-listatareas-3312c}"
SITE_ID="${FIREBASE_SITE_ID:-mico-merindades-ia}"

echo "=== MicoMerindades IA · Despliegue seguro en Firebase ==="
echo "Proyecto: ${PROJECT_ID}"
echo "Sitio aislado: ${SITE_ID} (no modifica moromoney-app ni otros sitios)"
echo ""

echo "1/4 Creando el sitio de Hosting '${SITE_ID}' si no existe..."
npx firebase-tools@latest hosting:sites:create "${SITE_ID}" --project "${PROJECT_ID}" || true
npx firebase-tools@latest target:apply hosting mico-merindades-ia "${SITE_ID}" --project "${PROJECT_ID}"

echo ""
echo "2/4 Instalando dependencias de Cloud Functions..."
(cd functions && npm install)

echo ""
echo "3/4 Configurando secreto GEMINI_API_KEYS en Firebase Secret Manager..."
echo "    (Pega tus claves de Google AI Studio separadas por comas o saltos de línea y pulsa Enter)"
npx firebase-tools@latest functions:secrets:set GEMINI_API_KEYS --project "${PROJECT_ID}"

echo ""
echo "4/4 Desplegando SOLO hosting:mico-merindades-ia y functions:mico-merindades-ia..."
npx firebase-tools@latest deploy \
  --project "${PROJECT_ID}" \
  --only hosting:mico-merindades-ia,functions:mico-merindades-ia

echo ""
echo "✅ Listo! Tu PWA está en vivo en: https://${SITE_ID}.web.app"
