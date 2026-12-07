/**
 * MicoMerindades IA — Escáner IA Multimodal con Gemini 4 (Hydrogen / Neon / Carbon)
 * Soporta hasta 3 fotografías simultáneas (sombrero, himenio, pie), rotación de múltiples
 * claves de Google AI Studio (guardadas solo en localStorage) y Clave de Campo Offline.
 */

window.MicoAIScanner = (() => {
  const API_KEYS_STORAGE = 'mico_gemini_api_keys_v2';
  const LEGACY_KEY_STORAGE = 'mico_gemini_api_key';
  const MODEL_STORAGE = 'mico_gemini_model_v2';
  const PROXY_URL_STORAGE = 'mico_gemini_proxy_url_v1';

  const SUPPORTED_MODELS = [
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Recomendado · Visión rápida + capa gratuita)' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Visión profunda y razonamiento 1M)' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Máxima precisión frontier en visión)' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Ultra-rápido / respaldo)' }
  ];

  // Hasta 3 imágenes para análisis micológico completo (sombrero, láminas/poros, base del pie)
  let images = [];
  let detectedColorHint = null;
  let proxyAutoDetected = false;

  function isFirebaseHost() {
    const h = (window.location.hostname || '').toLowerCase();
    return h.endsWith('.web.app') || h.endsWith('.firebaseapp.com');
  }

  function getProxyUrl() {
    const saved = (localStorage.getItem(PROXY_URL_STORAGE) || '').trim();
    if (saved) return saved;
    if (isFirebaseHost()) return '/api/gemini';
    return '';
  }

  function setProxyUrl(url) {
    const clean = (url || '').trim();
    if (clean) localStorage.setItem(PROXY_URL_STORAGE, clean);
    else localStorage.removeItem(PROXY_URL_STORAGE);
    return clean;
  }

  async function checkProxyHealth() {
    const url = getProxyUrl();
    if (!url) return { active: false };
    try {
      const healthUrl = url.endsWith('/health') ? url : `${url.replace(/\/+$/, '')}/health`;
      const res = await fetch(healthUrl, { cache: 'no-store' });
      if (!res.ok) return { active: false };
      const data = await res.json();
      proxyAutoDetected = Boolean(data?.ok);
      return { active: proxyAutoDetected, keysConfigured: data?.keysConfigured || 0, url };
    } catch {
      proxyAutoDetected = false;
      return { active: false };
    }
  }

  function getApiKeys() {
    const raw = localStorage.getItem(API_KEYS_STORAGE) || localStorage.getItem(LEGACY_KEY_STORAGE) || '';
    const list = raw
      .split(/[\n,;]+/)
      .map(k => k.trim())
      .filter(Boolean);
    // Priorizar claves Auth modernas de Google AI Studio (AQ.) frente a las antiguas AIzaSy
    return list.sort((a, b) => (b.startsWith('AQ.') ? 1 : 0) - (a.startsWith('AQ.') ? 1 : 0));
  }

  function getApiKeysRaw() {
    return localStorage.getItem(API_KEYS_STORAGE) || localStorage.getItem(LEGACY_KEY_STORAGE) || '';
  }

  function setApiKeysRaw(raw) {
    const cleanLines = Array.from(new Set(
      (raw || '')
        .split(/[\n,;]+/)
        .map(k => k.trim())
        .filter(Boolean)
    ));
    if (cleanLines.length) {
      localStorage.setItem(API_KEYS_STORAGE, cleanLines.join('\n'));
      localStorage.setItem(LEGACY_KEY_STORAGE, cleanLines[0]);
    } else {
      localStorage.removeItem(API_KEYS_STORAGE);
      localStorage.removeItem(LEGACY_KEY_STORAGE);
    }
    return cleanLines;
  }

  function maskKey(k) {
    if (!k || k.length < 12) return '****';
    return `${k.slice(0, 7)}…${k.slice(-4)}`;
  }

  function getSelectedModel() {
    return localStorage.getItem(MODEL_STORAGE) || 'gemini-4-hydrogen';
  }

  function setSelectedModel(modelId) {
    const clean = (modelId || 'gemini-4-hydrogen').trim();
    localStorage.setItem(MODEL_STORAGE, clean);
    return clean;
  }

  /**
   * Comprime hasta 3 fotos en cliente y analiza el tono dominante del sombrero de la foto principal.
   */
  async function addImageFiles(fileList) {
    const files = Array.from(fileList || []).slice(0, 3);
    if (!files.length) return { images, colorHint: detectedColorHint };

    const processed = [];
    for (const file of files) {
      const item = await compressOneFile(file);
      processed.push(item);
    }
    images = [...images, ...processed].slice(0, 3);
    detectedColorHint = images[0]?.colorHint || null;
    return { images, colorHint: detectedColorHint, rgb: images[0]?.rgb };
  }

  function compressOneFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagen no soportado'));
        img.onload = () => {
          const maxSide = 1200;
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
          const base64 = dataUrl.split(',')[1];

          const sx = Math.floor(w * 0.3);
          const sy = Math.floor(h * 0.28);
          const sw = Math.max(10, Math.floor(w * 0.4));
          const sh = Math.max(10, Math.floor(h * 0.4));
          const pixels = ctx.getImageData(sx, sy, sw, sh).data;

          let rSum = 0, gSum = 0, bSum = 0, count = 0;
          for (let i = 0; i < pixels.length; i += 16) {
            rSum += pixels[i];
            gSum += pixels[i + 1];
            bSum += pixels[i + 2];
            count++;
          }
          const avgR = Math.round(rSum / Math.max(1, count));
          const avgG = Math.round(gSum / Math.max(1, count));
          const avgB = Math.round(bSum / Math.max(1, count));

          resolve({
            previewUrl: dataUrl,
            base64,
            mime: 'image/jpeg',
            rgb: { r: avgR, g: avgG, b: avgB },
            colorHint: classifyColor(avgR, avgG, avgB)
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function classifyColor(r, g, b) {
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (d !== 0) {
      if (max === r / 255) h = ((g - b) / 255 / d) % 6;
      else if (max === g / 255) h = (b - r) / 255 / d + 2;
      else h = (r - g) / 255 / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }

    if (l > 0.78 && s < 0.25) return { id: 'blanco', label: 'Blanco / Crema' };
    if (l < 0.22) return { id: 'negro', label: 'Oscuro / Negro' };
    if (s < 0.16) return { id: 'gris', label: 'Grisáceo / Pizarra' };
    if (h >= 340 || h < 15) return l < 0.42 ? { id: 'marron', label: 'Pardo / Caoba' } : { id: 'rojo', label: 'Rojizo' };
    if (h >= 15 && h < 36) return l < 0.48 ? { id: 'marron', label: 'Marrón / Castaño' } : { id: 'naranja', label: 'Naranja' };
    if (h >= 36 && h < 62) return s > 0.45 ? { id: 'amarillo', label: 'Amarillo dorado' } : { id: 'ocre', label: 'Ocre / Avellana' };
    if (h >= 62 && h < 165) return { id: 'verde', label: 'Verdoso / Oliva' };
    return { id: 'violeta', label: 'Violáceo / Gris' };
  }

  /**
   * Motor Offline de Clave Dicotómica Ponderada (100% sin cobertura).
   */
  function runOfflineMatch(criteria) {
    const speciesList = window.MICO_DATA.species;
    const month = new Date().getMonth() + 1;

    const scored = speciesList.map(sp => {
      let score = 0;
      let maxPossible = 0;
      const reasons = [];

      if (criteria.hymenium && criteria.hymenium !== 'cualquiera') {
        maxPossible += 40;
        if (sp.traits.hymenium === criteria.hymenium) { score += 40; reasons.push(`Himenio: ${criteria.hymenium}`); }
        else score -= 22;
      }
      if (criteria.capColor && criteria.capColor !== 'cualquiera') {
        maxPossible += 22;
        if (sp.traits.capColors.includes(criteria.capColor)) { score += 22; reasons.push('Color sombrero compatible'); }
      }
      if (criteria.habitat && criteria.habitat !== 'cualquiera') {
        maxPossible += 18;
        if (sp.habitats.includes(criteria.habitat)) { score += 18; reasons.push(`Hábitat: ${criteria.habitat}`); }
      }
      if (criteria.ring && criteria.ring !== 'cualquiera') {
        maxPossible += 16;
        if (sp.traits.ring === criteria.ring) { score += 16; reasons.push(criteria.ring === 'si' ? 'Presenta anillo' : 'Sin anillo'); }
        else score -= 12;
      }
      if (criteria.volva && criteria.volva !== 'cualquiera') {
        maxPossible += 18;
        if (sp.traits.volva === criteria.volva) { score += 18; reasons.push(criteria.volva === 'si' ? 'Presenta volva basal' : 'Sin volva'); }
        else score -= 16;
      }
      if (criteria.bruising && criteria.bruising !== 'cualquiera') {
        maxPossible += 18;
        if (sp.traits.bruising === criteria.bruising) { score += 18; reasons.push('Reacción al corte coincidente'); }
        else score -= 10;
      }
      if (sp.months.includes(month)) score += 4;

      const pct = maxPossible > 0
        ? Math.max(5, Math.min(96, Math.round(((score + maxPossible * 0.25) / (maxPossible * 1.25)) * 100)))
        : 50;

      return { species: sp, score, pct, reasons };
    });

    scored.sort((a, b) => b.score - a.score || b.pct - a.pct);
    const top = scored.slice(0, 4);
    const dangerAlert = top.some(item => item.species.edibility === 'mortal' || item.species.edibility === 'toxica');
    return { top, dangerAlert };
  }

  /**
   * Prueba el proxy de Firebase (si está activo) o todas las claves guardadas en localStorage.
   */
  async function testApiConnection() {
    const model = getSelectedModel();
    const proxyUrl = getProxyUrl();
    if (proxyUrl) {
      try {
        const res = await fetch(proxyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, testOnly: true })
        });
        if (res.ok) {
          const data = await res.json();
          proxyAutoDetected = true;
          return {
            ok: true,
            viaProxy: true,
            model: data.model || model,
            workingCount: data.keysConfigured || 1,
            totalCount: data.keysConfigured || 1,
            results: [{ masked: 'Firebase Secrets', type: 'Proxy Servidor', ok: true, status: 200 }]
          };
        }
      } catch {
        // Seguir a claves locales si existen
      }
    }

    const keys = getApiKeys();
    if (!keys.length) throw new Error('No hay proxy activo ni claves API guardadas en este navegador.');
    const results = [];
    let workingCount = 0;

    for (const key of keys) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'OK' }] }],
            generationConfig: { maxOutputTokens: 8 }
          })
        });
        if (res.ok) {
          workingCount++;
          results.push({ masked: maskKey(key), type: key.startsWith('AQ.') ? 'Auth AQ.' : 'Standard', ok: true, status: 200 });
        } else {
          results.push({ masked: maskKey(key), type: key.startsWith('AQ.') ? 'Auth AQ.' : 'Standard', ok: false, status: res.status });
        }
      } catch {
        results.push({ masked: maskKey(key), type: key.startsWith('AQ.') ? 'Auth AQ.' : 'Standard', ok: false, status: 'RED' });
      }
    }

    if (!workingCount) {
      throw new Error(`Ninguna de las ${keys.length} clave(s) respondió 200 con ${model}. Revisa si las claves AIzaSy están restringidas o usa una clave Auth (AQ.).`);
    }
    return { ok: true, model, workingCount, totalCount: keys.length, results };
  }

  /**
   * Análisis Multimodal de Visión con Gemini 4 (Hydrogen / Neon / Carbon):
   * 1) Si existe proxy de Firebase (/api/gemini), lo usa sin pedir claves al usuario.
   * 2) Si no, usa las claves locales de Google AI Studio con rotación automática.
   */
  async function analyzeWithGemini(criteria) {
    if (!images.length) throw new Error('NO_IMAGE');

    const primaryModel = getSelectedModel();
    const fieldContext = [
      criteria.habitat !== 'cualquiera' ? `Hábitat: ${criteria.habitat}` : null,
      criteria.hymenium !== 'cualquiera' ? `Himenio: ${criteria.hymenium}` : null,
      criteria.ring !== 'cualquiera' ? `Anillo: ${criteria.ring}` : null,
      criteria.volva !== 'cualquiera' ? `Volva: ${criteria.volva}` : null,
      criteria.bruising !== 'cualquiera' ? `Corte/látex: ${criteria.bruising}` : null
    ].filter(Boolean).join('; ');

    const prompt = `Eres un micólogo especialista en la comarca de Las Merindades (Bercedo, Alto del Cabrío, Espinosa de los Monteros, Coto BU-50008, Burgos, España).
Analiza con máximo rigor morfológico estas ${images.length} fotografía(s) de una seta silvestre${fieldContext ? ` junto con las observaciones de campo (${fieldContext})` : ''}.
Reglas estrictas de seguridad:
1. Evalúa por separado: sombrero (cutícula, margen), himenio (láminas/poros/pliegues/aguijones y color) y pie (retícula, anillo, volva basal).
2. Si falta vista del himenio o de la base del pie (volva), indícalo explícitamente en "datos_faltantes" y limita la confianza.
3. Prioriza descartar confusiones mortales o tóxicas presentes en Burgos (Amanita phalloides, Entoloma sinuatum, Inocybe erubescens, Rubroboletus satanas, Galerina marginata, Lepiota pequeñas).

Responde EXCLUSIVAMENTE en JSON válido (sin markdown):
{
  "especie_probable": "Nombre común y nombre científico",
  "confianza_pct": 0,
  "comestibilidad": "excelente | comestible | precaucion | toxica | mortal | indeterminada",
  "etiqueta_comestibilidad": "Etiqueta clara en español",
  "analisis_morfologico": {
    "sombrero": "descripción breve observada",
    "himenio": "descripción breve observada",
    "pie_y_base": "descripción breve observada"
  },
  "rasgos_observados": ["rasgo 1", "rasgo 2", "rasgo 3"],
  "datos_faltantes": "Qué foto adicional ayudaría a confirmar (o 'Ninguno' si se ven todos los planos)",
  "confusiones_peligrosas": ["especie peligrosa similar 1"],
  "normativa_bu50008": "Tamaño mínimo legal CyL y cupo en BU-50008 si aplica",
  "consejo_campo": "Consejo práctico de seguridad y verificación presencial obligatoria."
}`;

    // 1. Intentar vía Firebase Cloud Function Proxy (cero claves en el navegador)
    const proxyUrl = getProxyUrl();
    if (proxyUrl) {
      try {
        const res = await fetch(proxyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: primaryModel,
            prompt,
            images: images.map(im => ({ mime: im.mime, base64: im.base64 }))
          })
        });
        if (res.ok) {
          const parsed = await res.json();
          parsed._photosCount = images.length;
          return parsed;
        }
      } catch {
        // Fallback a claves locales si el usuario también las configuró
      }
    }

    // 2. Modo directo BYOK desde el navegador
    const keys = getApiKeys();
    if (!keys.length) throw new Error('NO_API_KEY');

    const modelChain = Array.from(new Set([primaryModel, 'gemini-4-hydrogen', 'gemini-3.8-flash']));
    const parts = [
      { text: prompt },
      ...images.map(im => ({ inline_data: { mime_type: im.mime, data: im.base64 } }))
    ];

    const body = {
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json'
      }
    };

    let lastErr = null;
    for (const model of modelChain) {
      for (let kIdx = 0; kIdx < keys.length; kIdx++) {
        const key = keys[kIdx];
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': key
            },
            body: JSON.stringify(body)
          });

          if (!response.ok) {
            const errTxt = await response.text();
            lastErr = new Error(`${model} (${maskKey(key)} · HTTP ${response.status}): ${errTxt.slice(0, 120)}`);
            if ([400, 401, 403, 429].includes(response.status) && kIdx < keys.length - 1) continue;
            if (response.status === 404) break;
            continue;
          }

          const data = await response.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleanJson = rawText.replace(/```json|```/g, '').trim();
          const parsed = JSON.parse(cleanJson);
          parsed._modelUsed = model;
          parsed._photosCount = images.length;
          return parsed;
        } catch (err) {
          lastErr = err;
        }
      }
    }

    throw lastErr || new Error('No se pudo conectar con Google AI Studio.');
  }

  function clearImages() {
    images = [];
    detectedColorHint = null;
  }

  function getImages() {
    return images;
  }

  return {
    SUPPORTED_MODELS,
    getProxyUrl,
    setProxyUrl,
    checkProxyHealth,
    isProxyReady: () => proxyAutoDetected || Boolean(getProxyUrl()),
    getApiKeys,
    getApiKeysRaw,
    setApiKeysRaw,
    getSelectedModel,
    setSelectedModel,
    addImageFiles,
    runOfflineMatch,
    testApiConnection,
    analyzeWithGemini,
    clearImages,
    getImages,
    hasImage: () => images.length > 0
  };
})();
