/**
 * MicoMerindades IA — Escáner IA Dual (Gemini Vision BYOK + Motor Dicotómico Offline)
 * Incluye analizador cromático local en Canvas para orientar el color del sombrero sin conexión.
 */

window.MicoAIScanner = (() => {
  const API_KEY_STORAGE = 'mico_gemini_api_key';
  let currentImageBase64 = null;
  let currentImageMime = 'image/jpeg';
  let detectedColorHint = null;

  function getApiKey() {
    return localStorage.getItem(API_KEY_STORAGE) || '';
  }

  function setApiKey(key) {
    const clean = (key || '').trim();
    if (clean) localStorage.setItem(API_KEY_STORAGE, clean);
    else localStorage.removeItem(API_KEY_STORAGE);
  }

  /**
   * Comprime la foto seleccionada en cliente y extrae el tono cromático dominante del centro.
   */
  function processImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagen no soportado'));
        img.onload = () => {
          const maxSide = 960;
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

          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          currentImageBase64 = dataUrl.split(',')[1];
          currentImageMime = 'image/jpeg';

          // Análisis cromático en la región central (40% x 40%) donde suele estar el sombrero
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
          detectedColorHint = classifyColor(avgR, avgG, avgB);

          resolve({
            previewUrl: dataUrl,
            rgb: { r: avgR, g: avgG, b: avgB },
            colorHint: detectedColorHint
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

      // 1. Himenio (peso más alto: rasgo morfológico definitivo)
      if (criteria.hymenium && criteria.hymenium !== 'cualquiera') {
        maxPossible += 40;
        if (sp.traits.hymenium === criteria.hymenium) {
          score += 40;
          reasons.push(`Himenio: ${criteria.hymenium}`);
        } else {
          score -= 22;
        }
      }

      // 2. Color del sombrero
      if (criteria.capColor && criteria.capColor !== 'cualquiera') {
        maxPossible += 22;
        if (sp.traits.capColors.includes(criteria.capColor)) {
          score += 22;
          reasons.push(`Color sombrero compatible`);
        }
      }

      // 3. Hábitat en BU-50008
      if (criteria.habitat && criteria.habitat !== 'cualquiera') {
        maxPossible += 18;
        if (sp.habitats.includes(criteria.habitat)) {
          score += 18;
          reasons.push(`Hábitat: ${criteria.habitat}`);
        }
      }

      // 4. Anillo / Volva (crítico para seguridad Amanita / Macrolepiota / Galerina)
      if (criteria.ring && criteria.ring !== 'cualquiera') {
        maxPossible += 16;
        if (sp.traits.ring === criteria.ring) {
          score += 16;
          reasons.push(criteria.ring === 'si' ? 'Presenta anillo' : 'Sin anillo');
        } else {
          score -= 12;
        }
      }

      if (criteria.volva && criteria.volva !== 'cualquiera') {
        maxPossible += 18;
        if (sp.traits.volva === criteria.volva) {
          score += 18;
          reasons.push(criteria.volva === 'si' ? 'Presenta volva basal' : 'Sin volva');
        } else {
          score -= 16;
        }
      }

      // 5. Reacción al corte / látex
      if (criteria.bruising && criteria.bruising !== 'cualquiera') {
        maxPossible += 18;
        if (sp.traits.bruising === criteria.bruising) {
          score += 18;
          reasons.push('Reacción al corte coincidente');
        } else {
          score -= 10;
        }
      }

      // Pequeño bono estacional si coincide con el mes actual
      if (sp.months.includes(month)) {
        score += 4;
      }

      const pct = maxPossible > 0
        ? Math.max(5, Math.min(96, Math.round(((score + maxPossible * 0.25) / (maxPossible * 1.25)) * 100)))
        : 50;

      return { species: sp, score, pct, reasons };
    });

    scored.sort((a, b) => b.score - a.score || b.pct - a.pct);
    const top = scored.slice(0, 4);

    // Detectar si alguna especie mortal o tóxica está entre las candidatas para mostrar alerta prominente
    const dangerAlert = top.some(item => item.species.edibility === 'mortal' || item.species.edibility === 'toxica');

    return { top, dangerAlert };
  }

  /**
   * Análisis Multimodal Real con Google Gemini Vision API (BYOK local).
   */
  async function analyzeWithGemini(criteria) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error('NO_API_KEY');
    }
    if (!currentImageBase64) {
      throw new Error('NO_IMAGE');
    }

    const fieldContext = [
      criteria.habitat !== 'cualquiera' ? `Hábitat observado: ${criteria.habitat}` : null,
      criteria.hymenium !== 'cualquiera' ? `Himenio observado: ${criteria.hymenium}` : null,
      criteria.ring !== 'cualquiera' ? `Anillo: ${criteria.ring}` : null,
      criteria.volva !== 'cualquiera' ? `Volva: ${criteria.volva}` : null,
      criteria.bruising !== 'cualquiera' ? `Corte/látex: ${criteria.bruising}` : null
    ].filter(Boolean).join('; ');

    const prompt = `Eres un micólogo experto en la comarca de Las Merindades (Bercedo, Espinosa de los Monteros, Coto BU-50008, Burgos, España).
Analiza esta fotografía de una seta silvestre${fieldContext ? ` junto con las notas de campo del recolector (${fieldContext})` : ''}.
Sé conservador y prioriza SIEMPRE la seguridad alimentaria. Si la imagen no muestra claramente el himenio (láminas/poros) o la base del pie, indícalo como limitación y reduce la confianza.
Responde EXCLUSIVAMENTE en JSON válido con esta estructura exacta (sin markdown ni texto extra):
{
  "especie_probable": "Nombre común y científico",
  "confianza_pct": 0,
  "comestibilidad": "excelente | comestible | precaucion | toxica | mortal | indeterminada",
  "etiqueta_comestibilidad": "Resumen claro en español",
  "rasgos_observados": ["rasgo 1", "rasgo 2", "rasgo 3"],
  "confusiones_peligrosas": ["especie similar peligrosa 1"],
  "consejo_campo": "Consejo práctico y verificación presencial obligatoria antes de consumir."
}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{
        parts: [
          { text: prompt },
          { inline_data: { mime_type: currentImageMime, data: currentImageBase64 } }
        ]
      }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errTxt = await response.text();
      throw new Error(`Error API Gemini (${response.status}): ${errTxt.slice(0, 140)}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleanJson = rawText.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanJson);
  }

  function clearImage() {
    currentImageBase64 = null;
    detectedColorHint = null;
  }

  function hasImage() {
    return Boolean(currentImageBase64);
  }

  return {
    getApiKey,
    setApiKey,
    processImageFile,
    runOfflineMatch,
    analyzeWithGemini,
    clearImage,
    hasImage
  };
})();
