/**
 * MicoMerindades IA — Firebase Cloud Function (v2, europe-west1)
 * Proxy seguro para Google AI Studio (Gemini 4 Hydrogen / Neon / Carbon / 3.8 Flash).
 * Las claves viven únicamente en Firebase Secret Manager (GEMINI_API_KEYS), nunca en el frontend.
 */

const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

const GEMINI_API_KEYS = defineSecret('GEMINI_API_KEYS');

const ALLOWED_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-3.8-flash',
  'gemini-3.6-flash'
]);

function parseKeys(raw) {
  const list = String(raw || '')
    .split(/[\n,;]+/)
    .map(k => k.trim())
    .filter(Boolean);
  // Priorizar claves modernas Auth (AQ.)
  return list.sort((a, b) => (b.startsWith('AQ.') ? 1 : 0) - (a.startsWith('AQ.') ? 1 : 0));
}

exports.geminiVisionProxy = onRequest(
  {
    region: 'europe-west1',
    cors: true,
    timeoutSeconds: 60,
    memory: '256MiB',
    secrets: [GEMINI_API_KEYS]
  },
  async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    const keys = parseKeys(GEMINI_API_KEYS.value());

    // Health check para que la PWA detecte si el proxy servidor está listo sin pedir claves
    if (req.method === 'GET' || req.path.endsWith('/health')) {
      res.status(200).json({
        ok: keys.length > 0,
        keysConfigured: keys.length,
        defaultModel: 'gemini-4-hydrogen',
        region: 'europe-west1'
      });
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Método no permitido' });
      return;
    }

    if (!keys.length) {
      res.status(500).json({ error: 'GEMINI_API_KEYS no está configurado en Firebase Secrets.' });
      return;
    }

    const { model, prompt, images, testOnly } = req.body || {};
    const requestedModel = ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';
    const modelChain = Array.from(new Set([requestedModel, 'gemini-4-hydrogen', 'gemini-3.8-flash']));

    const parts = testOnly
      ? [{ text: 'Responde únicamente: OK' }]
      : [
          { text: String(prompt || '').slice(0, 8000) },
          ...((Array.isArray(images) ? images : []).slice(0, 3).map(im => ({
            inline_data: {
              mime_type: im.mime || 'image/jpeg',
              data: im.base64
            }
          })))
        ];

    if (!testOnly && parts.length < 2) {
      res.status(400).json({ error: 'Faltan imágenes para analizar.' });
      return;
    }

    const body = testOnly
      ? { contents: [{ parts }], generationConfig: { maxOutputTokens: 10 } }
      : {
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json'
          }
        };

    let lastStatus = 502;
    let lastError = 'No se pudo conectar con Google AI Studio.';

    for (const mdl of modelChain) {
      for (let i = 0; i < keys.length; i++) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:generateContent`;
          const upstream = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': keys[i]
            },
            body: JSON.stringify(body)
          });

          if (!upstream.ok) {
            lastStatus = upstream.status;
            const txt = await upstream.text();
            lastError = `${mdl} HTTP ${upstream.status}: ${txt.slice(0, 140)}`;
            if (upstream.status === 404) break;
            continue;
          }

          const data = await upstream.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (testOnly) {
            res.status(200).json({ ok: true, model: mdl, keysConfigured: keys.length });
            return;
          }

          const cleanJson = rawText.replace(/```json|```/g, '').trim();
          const parsed = JSON.parse(cleanJson);
          parsed._modelUsed = mdl;
          parsed._viaProxy = true;
          res.status(200).json(parsed);
          return;
        } catch (err) {
          lastError = err.message || String(err);
        }
      }
    }

    res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({ error: lastError });
  }
);
