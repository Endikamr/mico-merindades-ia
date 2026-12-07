/**
 * MicoMerindades IA v2 — Controlador Principal de la PWA
 * Rutas Ida y Vuelta, Google Maps / MCP, Setales Perretxico El Cabrío,
 * Gemini 4 Hydrogen/Neon/Carbon Vision y Tiempo Real (Suelo + Radar + Orto/Ocaso).
 */

(() => {
  const PERMIT_KEY = 'mico_permit_wallet_v1';
  const CHECKLIST_KEY = 'mico_checklist_v1';
  const THEME_KEY = 'mico_theme_v1';
  const MONTHS_SHORT = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  const PRESET_ORIGINS = {
    bercedo: { lat: 43.0956, lon: -3.4426, label: 'Bercedo de Montija (Burgos)' },
    cabrio: { lat: 43.09111, lon: -3.43556, label: 'Alto del Cabrío (750 m)' },
    espinosa: { lat: 43.0771, lon: -3.5494, label: 'Espinosa de los Monteros' },
    bilbao: { lat: 43.26301, lon: -2.93499, label: 'Bilbao (Centro)' },
    villasana: { lat: 43.0994, lon: -3.2856, label: 'Villasana de Mena' }
  };

  let deferredInstallPrompt = null;
  let activeEdibilityFilter = 'all';
  let activeHabitatFilter = 'all';
  let activeRouteTypeFilter = 'all';
  let selectedRouteId = 'ruta-cabrio-perretxico';
  let currentOrigin = window.MicoMapsMCP.getSavedOrigin() || PRESET_ORIGINS.bercedo;
  let radarVisible = false;
  let searchQuery = '';

  /* ---------- Inicialización ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initPWA();
    renderWeather(window.MicoWeather.getStation());
    // Refresco automático en tiempo real cada 10 minutos
    setInterval(() => renderWeather(window.MicoWeather.getStation()), 10 * 60 * 1000);

    renderSeasonalPicks();
    initScannerUI();
    initCatalogUI();
    initMapAndRoutesUI();
    initCotoUI();
    updateBasketSummary();

    const initialTab = location.hash.replace('#', '') || 'inicio';
    switchView(initialTab, false);
  });

  /* ---------- Tema (Día Botánico / Modo Monte OLED) ---------- */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'dia';
    applyTheme(saved);
    document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'monte' ? 'dia' : 'monte';
      applyTheme(next);
      showToast(next === 'monte' ? 'Modo Monte (OLED) activado' : 'Modo Día Botánico activado');
    });
  }

  function applyTheme(mode) {
    if (mode === 'monte') document.documentElement.setAttribute('data-theme', 'monte');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(THEME_KEY, mode);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) btn.textContent = mode === 'monte' ? '☀️ Día' : '🌲 Monte';
  }

  /* ---------- PWA Install & Service Worker ---------- */
  function initPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    const installBtn = document.getElementById('installPwaBtn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.hidden = false;
    });

    installBtn?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        installBtn.hidden = true;
        showToast('MicoMerindades IA instalada en tu dispositivo');
      }
      deferredInstallPrompt = null;
    });

    window.addEventListener('online', () => {
      showToast('Conexión recuperada · Actualizando tiempo en vivo');
      renderWeather(window.MicoWeather.getStation());
    });
    window.addEventListener('offline', () => showToast('Modo sin cobertura · Guía y setales disponibles offline'));
  }

  /* ---------- Navegación SPA ---------- */
  function initNavigation() {
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => switchView(el.getAttribute('data-nav'), true));
    });
    window.addEventListener('hashchange', () => switchView(location.hash.replace('#', '') || 'inicio', false));
  }

  function switchView(viewId, updateHash) {
    const valid = ['inicio', 'escaner', 'especies', 'mapa', 'coto'];
    const target = valid.includes(viewId) ? viewId : 'inicio';

    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + target));
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === target);
    });

    if (updateHash && location.hash !== '#' + target) {
      history.replaceState(null, '', '#' + target);
    }

    if (target === 'mapa') {
      window.MicoMap.init('cotoMap', (coords) => {
        const latInput = document.getElementById('spotLat');
        const lonInput = document.getElementById('spotLon');
        if (latInput && lonInput) {
          latInput.value = coords.lat;
          lonInput.value = coords.lon;
          showToast(`Coordenadas fijadas en mapa: ${coords.lat}, ${coords.lon}`);
        }
      });
      // Trazar la ruta activa ida y vuelta al entrar en mapa
      const route = window.MICO_DATA.routes.find(r => r.id === selectedRouteId) || window.MICO_DATA.routes[0];
      if (route) activateRoundTripRoute(route, false);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------- Vista 1: Tiempo en Tiempo Real (Suelo + 12h + 14d + Horario Legal) ---------- */
  async function renderWeather(stationKey) {
    document.querySelectorAll('[data-station]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-station') === stationKey);
    });

    const statusEl = document.getElementById('weatherStatusNote');
    if (statusEl) statusEl.textContent = 'Actualizando sensores meteorológicos y del suelo en tiempo real…';

    const data = await window.MicoWeather.fetchStation(stationKey);
    const { station, current, soil, legalWindow, nextHours, rain14d, rain7d, avgTemp14d, frostNights, past14Days, forecast, indices, offline, isEstimate } = data;

    // Horario legal Orto -> Ocaso
    const daylightBanner = document.getElementById('daylightBanner');
    const daylightText = document.getElementById('daylightBannerText');
    if (daylightBanner && daylightText && legalWindow) {
      daylightBanner.className = `daylight-banner ${legalWindow.isLegalNow ? 'legal' : 'night'}`;
      daylightText.textContent = `${legalWindow.isLegalNow ? '☀️' : '🌙'} ${legalWindow.label} · ${station.name}`;
    }

    document.getElementById('stationNameDisplay').textContent = `${station.name} (${station.elevation} m)`;
    document.getElementById('stationZoneNote').textContent = station.zoneNote;

    const ring = document.getElementById('fruitingScoreRing');
    ring.className = 'score-ring ' + indices.level;
    document.getElementById('fruitingScoreNum').textContent = indices.overall;
    document.getElementById('fruitingVerdict').textContent = indices.verdict;
    document.getElementById('fruitingAdvice').textContent = indices.advice;

    document.getElementById('metricTempNow').textContent = `${current.temp} °C (${current.feelsLike}°)`;
    document.getElementById('metricSoilTemp').textContent = `${soil.temp6} °C`;
    document.getElementById('metricSoilMoist').textContent = `${soil.moisturePct}%`;
    document.getElementById('metricRain14').textContent = `${rain14d} mm`;
    document.getElementById('metricHumidity').textContent = `${current.humidity}%`;
    document.getElementById('metricWind').textContent = `${current.wind}/${current.gusts} km/h`;
    document.getElementById('metricPressure').textContent = `${current.pressure} hPa${soil.dewPoint != null ? ` · ${soil.dewPoint}°` : ''}`;
    document.getElementById('metricFrost').textContent = frostNights > 0 ? `${frostNights} noches` : '0 heladas';

    if (statusEl) {
      const timeStr = new Date(data.savedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      statusEl.textContent = isEstimate
        ? 'Modo offline inicial · Estimación de referencia (conéctate para tiempo real)'
        : offline
          ? `Caché offline (${timeStr}) · ${current.wmo.icon} ${current.wmo.text}`
          : `🟢 En directo vía Open-Meteo (${timeStr}) · ${current.wmo.icon} ${current.wmo.text} · Precip. ahora: ${current.precipNow} mm · Lluvia 7d: ${rain7d} mm · Media 14d: ${avgTemp14d} °C`;
    }

    // Previsión hora a hora (próximas 12 horas)
    const hourlyEl = document.getElementById('hourlyStrip');
    if (hourlyEl) {
      hourlyEl.innerHTML = (nextHours && nextHours.length)
        ? nextHours.map((h, i) => `
          <div class="hour-pill">
            <div class="h-time">${i === 0 ? 'Ahora' : h.hour}</div>
            <span class="h-ico">${h.wmo.icon}</span>
            <div style="font-weight:700">${h.temp}°C</div>
            <div class="h-rain">${h.prob}% · ${h.rain}mm</div>
          </div>`).join('')
        : `<p class="small muted">Previsión horaria disponible al recuperar conexión.</p>`;
    }

    // Gráfico lluvia 14 días
    const maxRain = Math.max(12, ...past14Days.map(d => d.rain));
    document.getElementById('rainChart14d').innerHTML = past14Days.map(d => {
      const pct = Math.max(4, Math.round((d.rain / maxRain) * 100));
      const dayNum = d.date.slice(8, 10);
      return `<div class="rain-col" title="${d.date}: ${d.rain} mm (${d.tMin}°/${d.tMax}°)">
        <div class="rain-bar-track"><div class="rain-bar" style="height:${d.rain > 0 ? pct : 3}%"></div></div>
        <span class="rain-day">${dayNum}</span>
      </div>`;
    }).join('');

    // Barras hábitat
    const habMeta = {
      Hayedo: 'Alto el Caballo · La Cubilla · Cerneja',
      Robledal: 'Montija · Sotoscueva · laderas sur',
      Pinar: 'Pinar de Dosante · La Naviciada · Valdeporres',
      Pradera: 'El Cabrío · Bercedo · bordes de espino'
    };
    document.getElementById('habitatIndices').innerHTML = Object.entries(indices.habitats).map(([name, val]) => {
      const fillCls = val >= 68 ? '' : val >= 45 ? 'amber' : 'danger';
      return `<div>
        <div class="habitat-row-top">
          <span>${name} <span class="muted small" style="font-weight:400">· ${habMeta[name]}</span></span>
          <span class="mono">${val}/100</span>
        </div>
        <div class="progress-track"><div class="progress-fill ${fillCls}" style="width:${val}%"></div></div>
      </div>`;
    }).join('');

    // Previsión 5 días
    document.getElementById('forecastStrip').innerHTML = forecast.map((d, idx) => {
      const dt = new Date(d.date + 'T12:00:00');
      const label = idx === 0 ? 'Hoy' : dt.toLocaleDateString('es-ES', { weekday: 'short' });
      return `<div class="forecast-day">
        <div style="text-transform:capitalize;font-weight:600">${label}</div>
        <span class="f-ico">${d.wmo.icon}</span>
        <div class="f-temp">${d.tMin}°/${d.tMax}°</div>
        <div class="f-rain">${d.rain} mm</div>
      </div>`;
    }).join('');
  }

  document.addEventListener('click', (e) => {
    const stationBtn = e.target.closest('[data-station]');
    if (stationBtn) renderWeather(stationBtn.getAttribute('data-station'));
  });

  document.getElementById('refreshWeatherBtn')?.addEventListener('click', () => {
    renderWeather(window.MicoWeather.getStation());
    showToast('Actualizando tiempo en tiempo real…');
  });

  document.getElementById('openRadarShortcutBtn')?.addEventListener('click', () => {
    switchView('mapa', true);
    setTimeout(() => {
      radarVisible = true;
      const ok = window.MicoMap.toggleRadar(true);
      if (ok) {
        const btn = document.getElementById('btnToggleRadar');
        if (btn) btn.textContent = '🌧️ Ocultar radar';
        showToast('Radar de lluvia en tiempo real activado sobre el mapa');
      }
    }, 450);
  });

  function renderSeasonalPicks() {
    const month = new Date().getMonth() + 1;
    const container = document.getElementById('seasonalPicksGrid');
    if (!container) return;

    const inSeason = window.MICO_DATA.species.filter(s => s.months.includes(month) && s.edibility !== 'mortal' && s.edibility !== 'toxica');
    const picks = inSeason.length >= 3
      ? inSeason.slice(0, 3)
      : window.MICO_DATA.species.filter(s => ['calocybe-gambosa', 'boletus-edulis', 'lactarius-deliciosus'].includes(s.id));

    const monthName = new Date().toLocaleDateString('es-ES', { month: 'long' });
    const titleEl = document.getElementById('seasonalTitle');
    if (titleEl) {
      titleEl.textContent = inSeason.length >= 3
        ? `Especies destacadas en ${monthName}`
        : `Especies emblemáticas de Bercedo, El Cabrío y Espinosa`;
    }
    container.innerHTML = picks.map(sp => renderSpeciesCardHtml(sp)).join('');
    bindSpeciesCardClicks(container);
  }

  /* ---------- Vista 2: Escáner Gemini 4 Hydrogen / Neon / Carbon + Offline ---------- */
  function initScannerUI() {
    const fileInput = document.getElementById('scannerFileInput');
    const camInput = document.getElementById('scannerCameraInput');
    const uploadZone = document.getElementById('uploadZone');
    const multiPreview = document.getElementById('scannerMultiPreview');
    const uploadPrompt = document.getElementById('uploadPrompt');
    const colorChipWrap = document.getElementById('detectedColorChipWrap');
    const clearPhotoBtn = document.getElementById('clearPhotoBtn');

    const modelSelect = document.getElementById('geminiModelSelect');
    const customModelInput = document.getElementById('geminiCustomModelInput');
    const apiKeyInput = document.getElementById('geminiApiKeyInput');
    const apiKeyStatus = document.getElementById('apiKeyStatus');

    // Poblar selector de modelos Gemini 4
    if (modelSelect) {
      const savedModel = window.MicoAIScanner.getSelectedModel();
      modelSelect.innerHTML = window.MicoAIScanner.SUPPORTED_MODELS
        .map(m => `<option value="${m.id}">${m.label}</option>`).join('');
      const isPreset = window.MicoAIScanner.SUPPORTED_MODELS.some(m => m.id === savedModel);
      if (isPreset) {
        modelSelect.value = savedModel;
      } else if (customModelInput) {
        customModelInput.value = savedModel;
      }
      modelSelect.addEventListener('change', () => {
        if (customModelInput) customModelInput.value = '';
        window.MicoAIScanner.setSelectedModel(modelSelect.value);
        showToast(`Modelo activo: ${modelSelect.value}`);
      });
    }

    if (apiKeyInput) {
      apiKeyInput.value = window.MicoAIScanner.getApiKeysRaw();
      refreshApiKeyStatus();
    }

    function refreshApiKeyStatus() {
      const keys = window.MicoAIScanner.getApiKeys();
      const model = window.MicoAIScanner.getSelectedModel();
      const proxyUrl = window.MicoAIScanner.getProxyUrl();
      if (apiKeyStatus) {
        if (proxyUrl) {
          apiKeyStatus.textContent = `✅ Proxy seguro de Firebase detectado (${proxyUrl}) · No necesitas meter claves a mano · Modelo: ${model}.`;
          window.MicoAIScanner.checkProxyHealth().then(h => {
            if (h.active && apiKeyStatus) {
              apiKeyStatus.textContent = `✅ Proxy Firebase activo (${h.keysConfigured} clave/s en Secret Manager) · Modelo: ${model}.`;
            }
          });
        } else {
          apiKeyStatus.textContent = keys.length
            ? `✓ ${keys.length} clave(s) de Google AI Studio guardada(s) en local · Modelo activo: ${model}.`
            : `Sin clave API todavía · Puedes usar la Clave de Campo Offline o pegar tu clave de AI Studio para Gemini 4 Hydrogen.`;
        }
      }
    }

    document.getElementById('saveApiKeyBtn')?.addEventListener('click', () => {
      const savedKeys = window.MicoAIScanner.setApiKeysRaw(apiKeyInput.value);
      const custom = customModelInput?.value.trim();
      if (custom) window.MicoAIScanner.setSelectedModel(custom);
      else if (modelSelect) window.MicoAIScanner.setSelectedModel(modelSelect.value);
      refreshApiKeyStatus();
      showToast(savedKeys.length ? `${savedKeys.length} clave(s) guardada(s) en tu dispositivo` : 'Claves eliminadas');
    });

    document.getElementById('testGeminiBtn')?.addEventListener('click', async () => {
      if (apiKeyInput) window.MicoAIScanner.setApiKeysRaw(apiKeyInput.value);
      const custom = customModelInput?.value.trim();
      if (custom) window.MicoAIScanner.setSelectedModel(custom);
      refreshApiKeyStatus();
      try {
        showToast('Verificando claves guardadas con Google AI Studio…');
        const res = await window.MicoAIScanner.testApiConnection();
        const summary = res.results
          .map(r => `${r.ok ? '✅' : '⚠️'} ${r.masked} (${r.type}: ${r.status})`)
          .join(' · ');
        if (apiKeyStatus) {
          apiKeyStatus.textContent = `✅ ${res.workingCount}/${res.totalCount} clave(s) activa(s) con ${res.model} → ${summary}`;
        }
        showToast(`✅ ${res.workingCount}/${res.totalCount} clave(s) OK con ${res.model}`);
      } catch (err) {
        if (apiKeyStatus) apiKeyStatus.textContent = `❌ ${err.message}`;
        showToast(`❌ ${err.message}`);
      }
    });

    async function handleFiles(fileList) {
      try {
        const info = await window.MicoAIScanner.addImageFiles(fileList);
        if (!info.images.length) return;
        multiPreview.innerHTML = info.images
          .map((im, i) => `<img src="${im.previewUrl}" alt="Foto ${i + 1} de la seta">`).join('');
        multiPreview.hidden = false;
        uploadPrompt.hidden = true;
        clearPhotoBtn.hidden = false;

        if (info.rgb && info.colorHint) {
          const rgbCss = `rgb(${info.rgb.r}, ${info.rgb.g}, ${info.rgb.b})`;
          colorChipWrap.innerHTML = `<span class="color-swatch-chip">
            <span class="swatch-dot" style="background:${rgbCss}"></span>
            ${info.images.length}/3 foto(s) · Tono sombrero: ${info.colorHint.label}
          </span>`;
          const capSelect = document.getElementById('traitCapColor');
          if (capSelect) capSelect.value = info.colorHint.id;
        }
        runOfflineIdentification();
        showToast(`${info.images.length} foto(s) lista(s) para Gemini 4 Vision`);
      } catch (err) {
        showToast(err.message);
      }
    }

    document.getElementById('btnTakeCamera')?.addEventListener('click', (e) => { e.stopPropagation(); camInput?.click(); });
    document.getElementById('btnPickGallery')?.addEventListener('click', (e) => { e.stopPropagation(); fileInput?.click(); });
    uploadZone?.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      fileInput?.click();
    });
    fileInput?.addEventListener('change', () => handleFiles(fileInput.files));
    camInput?.addEventListener('change', () => handleFiles(camInput.files));

    clearPhotoBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      window.MicoAIScanner.clearImages();
      if (fileInput) fileInput.value = '';
      if (camInput) camInput.value = '';
      multiPreview.hidden = true;
      multiPreview.innerHTML = '';
      uploadPrompt.hidden = false;
      clearPhotoBtn.hidden = true;
      colorChipWrap.innerHTML = '';
      document.getElementById('geminiResultBox').innerHTML = '';
    });

    ['traitHymenium', 'traitHabitat', 'traitCapColor', 'traitRing', 'traitVolva', 'traitBruising'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', runOfflineIdentification);
    });

    document.getElementById('resetTraitsBtn')?.addEventListener('click', () => {
      ['traitHymenium', 'traitHabitat', 'traitCapColor', 'traitRing', 'traitVolva', 'traitBruising'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = 'cualquiera';
      });
      runOfflineIdentification();
    });

    const geminiBtn = document.getElementById('runGeminiBtn');
    geminiBtn?.addEventListener('click', async () => {
      const resultBox = document.getElementById('geminiResultBox');
      if (!window.MicoAIScanner.hasImage()) {
        showToast('Sube o haz al menos 1 foto de la seta primero');
        return;
      }
      if (!window.MicoAIScanner.isProxyReady() && !window.MicoAIScanner.getApiKeys().length) {
        const details = document.getElementById('geminiConfigDetails');
        if (details) details.open = true;
        showToast('Añade tu clave API de Google AI Studio (o despliega en Firebase con Secret Manager)');
        return;
      }

      const activeModel = window.MicoAIScanner.getSelectedModel();
      geminiBtn.disabled = true;
      geminiBtn.textContent = `Analizando con ${activeModel}…`;
      resultBox.innerHTML = `<div class="panel mt-md"><p class="small muted">Analizando morfología (${window.MicoAIScanner.getImages().length} foto/s) con <strong>${escapeHtml(activeModel)}</strong> y contexto de Coto BU-50008…</p></div>`;

      try {
        const ai = await window.MicoAIScanner.analyzeWithGemini(readFieldCriteria());
        const danger = ['mortal', 'toxica'].includes(ai.comestibilidad);
        const m = ai.analisis_morfologico || {};
        resultBox.innerHTML = `
          <div class="panel mt-md" style="border-color:${danger ? 'var(--danger)' : 'var(--forest-mid)'};background:${danger ? 'var(--danger-bg)' : 'var(--surface)'}">
            <div class="panel-header" style="margin-bottom:0.5rem">
              <div>
                <span class="mono small" style="color:var(--forest-mid);font-weight:700">VISION IA · ${escapeHtml(ai._modelUsed || activeModel)} (${ai._photosCount || 1} foto/s)</span>
                <h3 style="margin-top:0.2rem">${escapeHtml(ai.especie_probable || 'Sin determinar')}</h3>
              </div>
              <span class="badge ${danger ? 'badge-mortal' : 'badge-excelente'}">${ai.confianza_pct ?? '?'}% · ${escapeHtml(ai.etiqueta_comestibilidad || ai.comestibilidad)}</span>
            </div>

            ${(m.sombrero || m.himenio || m.pie_y_base) ? `
              <div class="morpho-grid">
                <div class="morpho-box"><strong>Sombrero</strong>${escapeHtml(m.sombrero || '—')}</div>
                <div class="morpho-box"><strong>Himenio</strong>${escapeHtml(m.himenio || '—')}</div>
                <div class="morpho-box"><strong>Pie / Base</strong>${escapeHtml(m.pie_y_base || '—')}</div>
              </div>` : ''}

            ${ai.datos_faltantes && ai.datos_faltantes.toLowerCase() !== 'ninguno' ? `
              <p class="small" style="color:var(--warn)"><strong>📸 Foto adicional recomendada:</strong> ${escapeHtml(ai.datos_faltantes)}</p>` : ''}

            <p class="small mt-sm"><strong>Rasgos clave:</strong></p>
            <ul class="detail-list">${(ai.rasgos_observados || []).map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>

            ${(ai.confusiones_peligrosas && ai.confusiones_peligrosas.length) ? `
              <p class="small" style="color:var(--danger)"><strong>⚠️ Confusiones peligrosas a descartar:</strong></p>
              <ul class="detail-list">${ai.confusiones_peligrosas.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}

            ${ai.normativa_bu50008 ? `<p class="small"><strong>📋 BU-50008 / CyL:</strong> ${escapeHtml(ai.normativa_bu50008)}</p>` : ''}
            <p class="small mt-sm"><strong>Consejo de seguridad:</strong> ${escapeHtml(ai.consejo_campo || 'Confirma siempre presencialmente con un micólogo antes de consumir.')}</p>
          </div>`;
      } catch (err) {
        resultBox.innerHTML = `<div class="safety-banner mt-md"><div><strong>Error al consultar Gemini Vision:</strong> ${escapeHtml(err.message)}. Revisa tu clave en Google AI Studio o utiliza la Clave de Campo Offline.</div></div>`;
      } finally {
        geminiBtn.disabled = false;
        geminiBtn.textContent = '✨ Analizar con Gemini 4 Vision IA';
      }
    });

    runOfflineIdentification();
  }

  function readFieldCriteria() {
    return {
      hymenium: document.getElementById('traitHymenium')?.value || 'cualquiera',
      habitat: document.getElementById('traitHabitat')?.value || 'cualquiera',
      capColor: document.getElementById('traitCapColor')?.value || 'cualquiera',
      ring: document.getElementById('traitRing')?.value || 'cualquiera',
      volva: document.getElementById('traitVolva')?.value || 'cualquiera',
      bruising: document.getElementById('traitBruising')?.value || 'cualquiera'
    };
  }

  function runOfflineIdentification() {
    const out = document.getElementById('offlineMatchesBox');
    if (!out) return;
    const { top, dangerAlert } = window.MicoAIScanner.runOfflineMatch(readFieldCriteria());

    let html = '';
    if (dangerAlert) {
      html += `<div class="safety-banner" style="margin-bottom:0.85rem">
        <span>☠️</span>
        <div><strong>ALERTA DE SEGURIDAD:</strong> Tus rasgos coinciden con al menos una especie <strong>tóxica o mortal</strong> presente en Bercedo/Espinosa.</div>
      </div>`;
    }

    html += top.map(({ species, pct, reasons }) => {
      const isDanger = species.edibility === 'mortal' || species.edibility === 'toxica';
      const thumb = species.image
        ? `<img src="${species.image}" alt="${species.common}" class="match-thumb">`
        : `<div class="match-thumb">${renderBotanicalSvg(species, 64, 52)}</div>`;

      return `<div class="match-card ${isDanger ? 'danger-match' : ''}" data-species-id="${species.id}">
        ${thumb}
        <div style="min-width:0">
          <div style="font-weight:700;font-size:0.94rem">${species.common}</div>
          <div class="species-sci">${species.scientific} · <span class="badge badge-${species.edibility}" style="font-size:0.65rem;padding:0.12rem 0.45rem">${species.edibilityLabel}</span></div>
          <div class="small muted mt-sm" style="margin-top:0.2rem">${reasons.length ? reasons.join(' · ') : species.habitats.join(', ')}</div>
        </div>
        <span class="match-pct">${pct}%</span>
      </div>`;
    }).join('');

    out.innerHTML = html;
    out.querySelectorAll('[data-species-id]').forEach(el => {
      el.addEventListener('click', () => openSpeciesModal(el.getAttribute('data-species-id')));
    });
  }

  /* ---------- Vista 3: Catálogo de Especies BU-50008 ---------- */
  function initCatalogUI() {
    document.getElementById('speciesSearch')?.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderCatalog();
    });

    document.querySelectorAll('[data-filter-edibility]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeEdibilityFilter = btn.getAttribute('data-filter-edibility');
        document.querySelectorAll('[data-filter-edibility]').forEach(b => b.classList.toggle('active', b === btn));
        renderCatalog();
      });
    });

    document.querySelectorAll('[data-filter-habitat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeHabitatFilter = btn.getAttribute('data-filter-habitat');
        document.querySelectorAll('[data-filter-habitat]').forEach(b => b.classList.toggle('active', b === btn));
        renderCatalog();
      });
    });

    const backdrop = document.getElementById('speciesModalBackdrop');
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('#closeSpeciesModal')) backdrop.classList.remove('open');
    });

    renderCatalog();
  }

  function renderCatalog() {
    const grid = document.getElementById('speciesCatalogGrid');
    const countEl = document.getElementById('catalogCountLabel');
    if (!grid) return;

    const filtered = window.MICO_DATA.species.filter(sp => {
      if (activeEdibilityFilter === 'peligrosas' && sp.edibility !== 'mortal' && sp.edibility !== 'toxica') return false;
      if (activeEdibilityFilter === 'excelente' && sp.edibility !== 'excelente') return false;
      if (activeEdibilityFilter === 'comestibles' && sp.edibility !== 'excelente' && sp.edibility !== 'comestible') return false;
      if (activeHabitatFilter !== 'all' && !sp.habitats.includes(activeHabitatFilter)) return false;

      if (searchQuery) {
        const hay = `${sp.common} ${sp.localName} ${sp.scientific} ${sp.summary} ${sp.habitats.join(' ')}`.toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    if (countEl) countEl.textContent = `${filtered.length} de ${window.MICO_DATA.species.length} especies`;
    if (!filtered.length) {
      grid.innerHTML = `<div class="panel" style="grid-column:1/-1;text-align:center"><p class="muted">No hay especies que coincidan con los filtros actuales.</p></div>`;
      return;
    }

    grid.innerHTML = filtered.map(sp => renderSpeciesCardHtml(sp)).join('');
    bindSpeciesCardClicks(grid);
  }

  function renderSpeciesCardHtml(sp) {
    const media = sp.image ? `<img src="${sp.image}" alt="${sp.common}" loading="lazy">` : renderBotanicalSvg(sp, 320, 240);
    return `<article class="species-card" data-species-id="${sp.id}" tabindex="0" role="button" aria-label="Ver ficha de ${sp.common}">
      <div class="species-media">
        ${media}
        <span class="badge badge-${sp.edibility}">${sp.edibilityLabel}</span>
      </div>
      <div class="species-body">
        <h3>${sp.common}</h3>
        <div class="species-sci">${sp.scientific} · ${sp.localName}</div>
        <p class="species-desc">${sp.summary}</p>
        <div class="species-tags">
          ${sp.habitats.map(h => `<span class="mini-tag">${h}</span>`).join('')}
          ${sp.minSizeCm > 0 ? `<span class="mini-tag">≥ ${sp.minSizeCm} cm</span>` : `<span class="mini-tag" style="color:var(--danger)">NO CONSUMIR</span>`}
        </div>
      </div>
    </article>`;
  }

  function bindSpeciesCardClicks(root) {
    root.querySelectorAll('[data-species-id]').forEach(card => {
      const open = () => openSpeciesModal(card.getAttribute('data-species-id'));
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }

  function openSpeciesModal(id) {
    const sp = window.MICO_DATA.species.find(s => s.id === id);
    if (!sp) return;

    const modalContent = document.getElementById('speciesModalContent');
    const heroHtml = sp.image ? `<img src="${sp.image}" alt="${sp.common}">` : renderBotanicalSvg(sp, 540, 260);
    const calHtml = MONTHS_SHORT.map((m, idx) => `<div class="month-cell ${sp.months.includes(idx + 1) ? 'active' : ''}">${m}</div>`).join('');

    modalContent.innerHTML = `
      <div class="modal-hero">
        ${heroHtml}
        <button class="modal-close" id="closeSpeciesModal" aria-label="Cerrar ficha">×</button>
      </div>
      <div class="modal-body">
        <span class="badge badge-${sp.edibility}">${sp.edibilityLabel}</span>
        <h2 style="margin-top:0.55rem">${sp.common}</h2>
        <div class="species-sci" style="font-size:0.95rem;margin-top:0.15rem">${sp.scientific} · ${sp.localName}</div>
        <p class="mt-sm" style="font-size:0.93rem">${sp.summary}</p>

        <div class="panel mt-md" style="background:var(--surface-soft);padding:0.9rem">
          <div class="small"><strong>🌲 En Bercedo / El Cabrío / Espinosa (BU-50008):</strong> ${sp.merindadesNote}</div>
          <div class="species-tags" style="padding-top:0.5rem">
            ${sp.habitats.map(h => `<span class="mini-tag">${h}</span>`).join('')}
            ${sp.minSizeCm > 0 ? `<span class="mini-tag">Tamaño mínimo CyL: ${sp.minSizeCm} cm</span>` : ''}
            <span class="mini-tag">Himenio: ${sp.traits.hymenium}</span>
          </div>
        </div>

        <h4 class="mt-md">Calendario habitual en Las Merindades</h4>
        <div class="month-calendar">${calHtml}</div>
        <h4>Claves de identificación en campo</h4>
        <ul class="detail-list">${sp.identification.map(i => `<li>${i}</li>`).join('')}</ul>
        <h4 style="color:var(--danger)">⚠️ Confusiones a vigilar</h4>
        <ul class="detail-list">${sp.confusions.map(c => `<li>${c}</li>`).join('')}</ul>
        <h4>Gastronomía / Seguridad</h4>
        <p class="small" style="color:var(--ink-secondary);margin-top:0.3rem">${sp.culinary}</p>
      </div>`;

    document.getElementById('speciesModalBackdrop').classList.add('open');
  }

  function renderBotanicalSvg(sp, w = 320, h = 240) {
    const c = sp.svgStyle || { cap: '#8c5328', capDark: '#5b3316', stipe: '#e8dcc4', gills: '#f2e8c9', shape: 'convex' };
    let body = '';
    if (c.shape === 'boletus') {
      body = `<path d="M132 135 C124 162, 118 192, 134 205 C148 214, 174 214, 188 205 C204 192, 198 162, 190 135 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.5"/><path d="M138 148 Q160 156 182 148 M136 164 Q160 172 184 164 M142 180 Q160 187 178 180" stroke="#7d6448" stroke-width="1.2" opacity="0.45" fill="none"/><ellipse cx="160" cy="133" rx="68" ry="18" fill="${c.gills}" stroke="#3b2f24" stroke-width="2.2"/><path d="M88 132 C88 64, 232 64, 232 132 C205 120, 115 120, 88 132 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.6"/>`;
    } else if (c.shape === 'amanita' || c.shape === 'amanita-spotted') {
      const spots = c.shape === 'amanita-spotted' ? `<circle cx="122" cy="95" r="6" fill="#fffdf8"/><circle cx="152" cy="78" r="7" fill="#fffdf8"/><circle cx="186" cy="88" r="6.5" fill="#fffdf8"/><circle cx="204" cy="108" r="5" fill="#fffdf8"/>` : '';
      body = `<path d="M148 118 L144 200 L176 200 L172 118 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/><path d="M145 144 Q160 158 175 144 L182 162 Q160 170 138 162 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2"/><path d="M134 185 C132 212, 188 212, 186 185 L178 176 L172 192 L160 178 L148 192 L142 176 Z" fill="#f7f4ec" stroke="#3b2f24" stroke-width="2.2"/><ellipse cx="160" cy="120" rx="70" ry="15" fill="${c.gills}" stroke="#3b2f24" stroke-width="2"/><path d="M88 120 C92 58, 228 58, 232 120 C195 110, 125 110, 88 120 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.6"/>${spots}`;
    } else if (c.shape === 'parasol') {
      body = `<path d="M153 108 L150 206 C150 214, 170 214, 170 206 L167 108 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.2"/><ellipse cx="160" cy="130" rx="16" ry="5" fill="#f7f4ec" stroke="#3b2f24" stroke-width="2"/><ellipse cx="160" cy="108" rx="82" ry="14" fill="${c.gills}" stroke="#3b2f24" stroke-width="2"/><path d="M76 108 C88 68, 140 72, 160 58 C180 72, 232 68, 244 108 C200 100, 120 100, 76 108 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/><ellipse cx="160" cy="68" rx="18" ry="8" fill="${c.capDark}"/>`;
    } else if (c.shape === 'trumpet') {
      body = `<path d="M148 205 C146 165, 134 125, 102 88 C122 72, 198 72, 218 88 C186 125, 174 165, 172 205 Z" fill="${c.gills}" stroke="#1c1b1a" stroke-width="2.5"/><ellipse cx="160" cy="88" rx="56" ry="18" fill="${c.capDark}" stroke="#1c1b1a" stroke-width="2.5"/><ellipse cx="160" cy="90" rx="34" ry="10" fill="#101010"/>`;
    } else if (c.shape === 'morel') {
      body = `<path d="M144 148 L140 205 C146 212, 174 212, 180 205 L176 148 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/><path d="M122 146 C112 102, 134 52, 160 48 C186 52, 208 102, 198 146 C182 158, 138 158, 122 146 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/><g fill="${c.capDark}" opacity="0.75"><ellipse cx="152" cy="76" rx="9" ry="11"/><ellipse cx="172" cy="82" rx="8" ry="10"/><ellipse cx="140" cy="104" rx="9" ry="12"/><ellipse cx="162" cy="108" rx="10" ry="12"/><ellipse cx="182" cy="108" rx="8" ry="11"/><ellipse cx="146" cy="134" rx="10" ry="9"/><ellipse cx="172" cy="134" rx="10" ry="9"/></g>`;
    } else if (c.shape === 'spines') {
      body = `<path d="M144 132 L140 202 C148 210, 172 210, 180 202 L176 132 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/><path d="M104 128 L108 143 M116 130 L120 146 M128 132 L131 148 M178 133 L180 149 M190 132 L193 148 M202 130 L206 146" stroke="#9e7f52" stroke-width="2.4" stroke-linecap="round"/><path d="M90 124 C92 78, 148 72, 166 78 C196 74, 232 90, 228 124 C200 134, 120 134, 90 124 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/>`;
    } else {
      const ringSvg = c.shape === 'small-ring' ? `<path d="M147 148 Q160 156 173 148" stroke="#3b2f24" stroke-width="2.6" fill="none"/>` : '';
      body = `<path d="M146 122 L142 202 C149 210, 171 210, 178 202 L174 122 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/>${ringSvg}<ellipse cx="160" cy="122" rx="66" ry="15" fill="${c.gills}" stroke="#3b2f24" stroke-width="2"/><path d="M92 122 C96 68, 224 68, 228 122 C192 114, 128 114, 92 122 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/>`;
    }
    return `<svg viewBox="0 0 320 240" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${sp.common}" style="max-width:100%;height:auto;display:block"><rect width="320" height="240" fill="#f7f4ec"/><ellipse cx="160" cy="208" rx="76" ry="10" fill="#d9d1be" opacity="0.65"/>${body}</svg>`;
  }

  /* ---------- Vista 4: Rutas Ida y Vuelta, Origen Personalizado, El Cabrío Importador y MCP ---------- */
  function initMapAndRoutesUI() {
    updateOriginDisplay();
    renderRoutesCatalog();
    renderParkingsList();
    renderPrivateSpotsList();
    renderCarStatus();
    initMcpConfigUI();

    // Poblar selector especies para setales
    const spSelect = document.getElementById('spotSpeciesSelect');
    if (spSelect) {
      const edible = window.MICO_DATA.species.filter(s => s.edibility === 'excelente' || s.edibility === 'comestible');
      spSelect.innerHTML = edible.map(s => `<option value="${s.common}">${s.common} (${s.scientific})</option>`).join('') + `<option value="Otra especie">Otra especie</option>`;
      // Preseleccionar Perretxico primero para facilitar la zona de El Cabrío
      spSelect.value = 'Perretxico / Seta de San Jorge';
    }

    // Punto de partida por GPS
    document.getElementById('btnOriginGps')?.addEventListener('click', async () => {
      try {
        showToast('Obteniendo tu ubicación GPS…');
        const c = await window.MicoMap.locateUser();
        setOrigin({ lat: c.lat, lon: c.lon, label: `Mi ubicación GPS (${c.lat.toFixed(4)}, ${c.lon.toFixed(4)})` });
      } catch (err) {
        showToast(err.message);
      }
    });

    // Punto de partida por dirección escrita (Geocodificación MCP o Nominatim)
    const geocodeTrigger = async () => {
      const inp = document.getElementById('originAddressInput');
      const query = inp?.value.trim();
      if (!query) return showToast('Escribe una dirección o localidad (ej. Bilbao, Bercedo…)');
      try {
        showToast(`Buscando "${query}"…`);
        const geo = await window.MicoMapsMCP.geocodeAddress(query);
        setOrigin({ lat: geo.lat, lon: geo.lon, label: `${geo.label} (${geo.provider})` });
      } catch (err) {
        showToast(err.message);
      }
    };
    document.getElementById('btnGeocodeOrigin')?.addEventListener('click', geocodeTrigger);
    document.getElementById('originAddressInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); geocodeTrigger(); }
    });

    // Accesos rápidos de origen
    document.querySelectorAll('[data-preset-origin]').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = PRESET_ORIGINS[btn.getAttribute('data-preset-origin')];
        if (preset) setOrigin(preset);
      });
    });

    // Botón Radar Lluvia en Tiempo Real
    document.getElementById('btnToggleRadar')?.addEventListener('click', (e) => {
      radarVisible = !radarVisible;
      const active = window.MicoMap.toggleRadar(radarVisible);
      e.target.textContent = active ? '🌧️ Ocultar radar' : '🌧️ Radar lluvia';
      showToast(active ? 'Radar de lluvia en tiempo real activado' : 'Radar de lluvia oculto');
    });

    // Filtros por tipo de ruta
    document.querySelectorAll('[data-route-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeRouteTypeFilter = btn.getAttribute('data-route-type');
        document.querySelectorAll('[data-route-type]').forEach(b => b.classList.toggle('active', b === btn));
        renderRoutesCatalog();
      });
    });

    // Ruta personalizada ida y vuelta pasando por los setales de Perretxico importados
    document.getElementById('btnCustomPerretxicoRoute')?.addEventListener('click', () => {
      const spots = window.MicoMap.loadSpots();
      const perretxicos = spots.filter(s =>
        (s.species || '').toLowerCase().includes('perretxico') ||
        (s.species || '').toLowerCase().includes('gambosa') ||
        (s.notes || '').toLowerCase().includes('cabr')
      );
      const targets = perretxicos.length ? perretxicos.slice(0, 7) : spots.slice(0, 7);
      if (!targets.length) {
        showToast('Importa primero tus marcadores de Google Maps (El Cabrío) o guarda algún setal abajo');
        document.getElementById('gmapsPasteInput')?.focus();
        return;
      }

      const startPt = { name: currentOrigin.label, lat: currentOrigin.lat, lon: currentOrigin.lon };
      const waypoints = [
        startPt,
        ...targets.map((s, idx) => ({ name: s.notes || `Setal Perretxico #${idx + 1}`, lat: s.lat, lon: s.lon })),
        startPt
      ];

      let totalKm = 0;
      for (let i = 0; i < waypoints.length - 1; i++) {
        totalKm += window.MicoMapsMCP.haversineKm(waypoints[i].lat, waypoints[i].lon, waypoints[i + 1].lat, waypoints[i + 1].lon) * 1.25;
      }

      const customRoute = {
        id: 'custom-perretxico-iv',
        name: `Mi Ruta Ida y Vuelta de Perretxicos (${targets.length} setales)`,
        types: ['perretxico'],
        typeLabel: 'Perretxico · Personalizada I/V',
        format: 'Ida y vuelta por tus setales',
        difficulty: 'Personalizada',
        distanceKm: Number(totalKm.toFixed(1)),
        elevationGainM: Math.round(totalKm * 28),
        durationMin: Math.max(30, Math.round(totalKm * 18)),
        season: 'Primavera (Abril – Junio)',
        habitat: 'Tus marcadores privados (El Cabrío / BU-50008)',
        targetSpecies: ['Calocybe gambosa (Perretxico)'],
        startName: currentOrigin.label,
        trailhead: { lat: targets[0].lat, lon: targets[0].lon },
        description: `Itinerario privado de ida y vuelta desde ${currentOrigin.label} recorriendo tus ${targets.length} marcadores guardados y regresando al punto de origen.`,
        waypoints
      };
      selectedRouteId = customRoute.id;
      activateRoundTripRoute(customRoute, true);
    });

    // Importador de Google Maps (Texto / Enlaces / Coordenadas)
    document.getElementById('btnImportGmapsText')?.addEventListener('click', () => {
      const txt = document.getElementById('gmapsPasteInput')?.value || '';
      try {
        const parsed = window.MicoMapsMCP.parseGoogleMapsImport(txt, '', 'Perretxico / Seta de San Jorge', 'Zona El Cabrío (Google Maps)');
        const res = window.MicoMap.addSpotsBulk(parsed);
        document.getElementById('gmapsPasteInput').value = '';
        renderPrivateSpotsList();
        updateBasketSummary();
        showToast(`✅ ${res.added} marcador(es) de Google Maps importados como setales de Perretxico`);
      } catch (err) {
        showToast(err.message);
      }
    });

    // Importador de archivos Google Takeout / My Maps KML / CSV / GPX
    const gmapsFile = document.getElementById('gmapsFileInput');
    document.getElementById('btnImportGmapsFile')?.addEventListener('click', () => gmapsFile?.click());
    gmapsFile?.addEventListener('change', () => {
      const file = gmapsFile.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = window.MicoMapsMCP.parseGoogleMapsImport(reader.result, file.name, 'Perretxico / Seta de San Jorge', `Importado de ${file.name}`);
          const res = window.MicoMap.addSpotsBulk(parsed);
          renderPrivateSpotsList();
          updateBasketSummary();
          showToast(`✅ ${res.added} setal(es) importados desde ${file.name}`);
        } catch (err) {
          showToast(err.message);
        }
      };
      reader.readAsText(file);
      gmapsFile.value = '';
    });

    // GPS, Coche, Form setales, GPX/JSON
    document.getElementById('btnGpsHere')?.addEventListener('click', async () => {
      try {
        const c = await window.MicoMap.locateUser();
        document.getElementById('spotLat').value = c.lat;
        document.getElementById('spotLon').value = c.lon;
        showToast(`GPS fijado (±${c.accuracy} m)`);
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('btnSaveCar')?.addEventListener('click', async () => {
      try {
        const c = await window.MicoMap.locateUser();
        window.MicoMap.saveCar({
          lat: c.lat,
          lon: c.lon,
          savedLabel: new Date().toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        });
        window.MicoMap.renderCarMarker();
        renderCarStatus();
        showToast('Ubicación del coche guardada');
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('btnCompassCar')?.addEventListener('click', async () => {
      const car = window.MicoMap.loadCar();
      if (!car) return showToast('Guarda primero la ubicación de tu coche');
      try {
        const me = await window.MicoMap.locateUser();
        const nav = window.MicoMap.distanceAndBearing(me.lat, me.lon, car.lat, car.lon);
        const distStr = nav.distM >= 1000 ? `${(nav.distM / 1000).toFixed(2)} km` : `${nav.distM} m`;
        document.getElementById('carCompassReadout').textContent = `🧭 Coche a ${distStr} · Rumbo ${nav.brng}° (${nav.cardinal})`;
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('btnClearCar')?.addEventListener('click', () => {
      window.MicoMap.saveCar(null);
      window.MicoMap.renderCarMarker();
      renderCarStatus();
      showToast('Ubicación del coche borrada');
    });

    document.getElementById('spotForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const lat = parseFloat(document.getElementById('spotLat').value);
      const lon = parseFloat(document.getElementById('spotLon').value);
      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        return showToast('Usa tu GPS o toca el mapa para fijar coordenadas');
      }
      window.MicoMap.addSpot({
        species: document.getElementById('spotSpeciesSelect').value,
        habitat: document.getElementById('spotHabitat').value,
        weightKg: document.getElementById('spotWeight').value,
        notes: document.getElementById('spotNotes').value,
        lat,
        lon
      });
      document.getElementById('spotNotes').value = '';
      renderPrivateSpotsList();
      updateBasketSummary();
      showToast('Setal guardado en privado en tu dispositivo');
    });

    document.getElementById('btnExportGpx')?.addEventListener('click', () => {
      downloadFile('setales-bu50008.gpx', window.MicoMap.exportGPX(), 'application/gpx+xml');
      showToast('Archivo GPX exportado');
    });

    document.getElementById('btnExportJson')?.addEventListener('click', () => {
      downloadFile('setales-bu50008.json', window.MicoMap.exportJSON(), 'application/json');
      showToast('Backup JSON exportado');
    });
  }

  function setOrigin(originObj) {
    currentOrigin = originObj;
    window.MicoMapsMCP.saveOrigin(originObj);
    updateOriginDisplay();
    showToast(`Punto de partida fijado: ${originObj.label}`);
    const route = window.MICO_DATA.routes.find(r => r.id === selectedRouteId);
    if (route) activateRoundTripRoute(route, false);
  }

  function updateOriginDisplay() {
    const el = document.getElementById('activeOriginLabel');
    if (el) el.textContent = `Origen actual: ${currentOrigin.label} (${currentOrigin.lat.toFixed(4)}, ${currentOrigin.lon.toFixed(4)})`;
  }

  function renderRoutesCatalog() {
    const grid = document.getElementById('routesCatalogGrid');
    if (!grid) return;

    const routes = window.MICO_DATA.routes.filter(r =>
      activeRouteTypeFilter === 'all' || r.types.includes(activeRouteTypeFilter)
    );

    grid.innerHTML = routes.map(r => `
      <article class="route-card ${r.id === selectedRouteId ? 'selected' : ''}" data-route-id="${r.id}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem">
          <span class="mini-tag" style="background:var(--forest-light);color:var(--forest-mid);font-weight:700">${r.typeLabel}</span>
          <span class="mono small muted">${r.difficulty}</span>
        </div>
        <h4 style="font-size:1.02rem;margin-top:0.15rem">${r.name}</h4>
        <p class="small muted">${r.description}</p>
        <div class="species-tags" style="padding-top:0.35rem">
          <span class="mini-tag">🔁 ${r.distanceKm} km I/V</span>
          <span class="mini-tag">⛰️ +${r.elevationGainM} m</span>
          <span class="mini-tag">⏱️ ${Math.floor(r.durationMin / 60)}h ${r.durationMin % 60}m</span>
        </div>
        <div class="small" style="color:var(--forest-mid);font-weight:600;margin-top:0.2rem">🍄 ${r.targetSpecies.join(' · ')}</div>
        <div style="display:flex;gap:0.45rem;margin-top:auto;padding-top:0.55rem">
          <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-select-route="${r.id}">Trazar Ida y Vuelta</button>
        </div>
      </article>`).join('');

    grid.querySelectorAll('[data-select-route]').forEach(btn => {
      btn.addEventListener('click', () => {
        const route = window.MICO_DATA.routes.find(r => r.id === btn.getAttribute('data-select-route'));
        if (route) {
          selectedRouteId = route.id;
          renderRoutesCatalog();
          activateRoundTripRoute(route, true);
        }
      });
    });
  }

  async function activateRoundTripRoute(route, scrollToMap) {
    const banner = document.getElementById('activeRouteBanner');
    if (banner) {
      banner.hidden = false;
      banner.innerHTML = `<p class="small">Calculando ruta ida y vuelta desde <strong>${escapeHtml(currentOrigin.label)}</strong> hasta <strong>${escapeHtml(route.startName)}</strong>…</p>`;
    }

    const approach = await window.MicoMapsMCP.computeApproachRoundTrip(currentOrigin, route.trailhead);
    window.MicoMap.drawRoundTripRoute({ route, origin: currentOrigin, approach });

    const gmapsCarUrl = window.MicoMapsMCP.buildGoogleMapsRoundTripUrl(currentOrigin, route, 'driving');
    const gmapsWalkUrl = window.MicoMapsMCP.buildGoogleMapsRoundTripUrl(currentOrigin, route, 'walking');

    if (banner) {
      banner.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem">
          <div>
            <div class="mono small" style="color:var(--forest-mid);font-weight:700">RUTA IDA Y VUELTA ACTIVA · ${escapeHtml(route.typeLabel.toUpperCase())}</div>
            <h3 style="margin-top:0.15rem">${escapeHtml(route.name)}</h3>
            <p class="small mt-sm" style="margin-top:0.25rem">
              <strong>🚗 Acceso I/V desde tu origen:</strong> ${approach.roundTripKm} km (${approach.oneWayKm} km ida · ~${approach.oneWayMin} min por trayecto · vía ${escapeHtml(approach.provider)})<br>
              <strong>🥾 Recorrido a pie I/V:</strong> ${route.distanceKm} km · +${route.elevationGainM} m · ${Math.floor(route.durationMin / 60)}h ${route.durationMin % 60}m · Regreso exacto al punto de inicio.
            </p>
          </div>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap">
            <a href="${gmapsCarUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">🗺️ Google Maps I/V (Coche) ↗</a>
            <a href="${gmapsWalkUrl}" target="_blank" rel="noopener" class="btn btn-amber btn-sm">🥾 Senda I/V Google Maps ↗</a>
            <button type="button" id="btnDownloadActiveRouteGpx" class="btn btn-outline btn-sm">⬇ GPX I/V</button>
          </div>
        </div>`;

      document.getElementById('btnDownloadActiveRouteGpx')?.addEventListener('click', () => {
        const gpx = window.MicoMapsMCP.buildRoundTripGPX(route, currentOrigin);
        downloadFile(`${route.id}-ida-y-vuelta.gpx`, gpx, 'application/gpx+xml');
        showToast('Track GPX Ida y Vuelta descargado');
      });
    }

    if (scrollToMap) {
      document.getElementById('activeRouteBanner')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function initMcpConfigUI() {
    const cfg = window.MicoMapsMCP.getMcpConfig();
    const urlInp = document.getElementById('mcpEndpointInput');
    const tokInp = document.getElementById('mcpTokenInput');
    const badge = document.getElementById('mcpStatusBadge');
    const log = document.getElementById('mcpTestLog');

    if (urlInp) urlInp.value = cfg.mcpUrl || '';
    if (tokInp) tokInp.value = cfg.mcpToken || '';
    if (cfg.mcpUrl && badge) {
      badge.textContent = '🔗 Google Maps MCP Configurado';
      badge.classList.add('connected');
    }

    document.getElementById('btnSaveMcp')?.addEventListener('click', () => {
      const saved = window.MicoMapsMCP.saveMcpConfig({ mcpUrl: urlInp?.value, mcpToken: tokInp?.value });
      if (badge) {
        badge.textContent = saved.mcpUrl ? '🔗 Google Maps MCP Configurado' : '🗺️ Google Maps + Open Routing';
        badge.classList.toggle('connected', Boolean(saved.mcpUrl));
      }
      showToast(saved.mcpUrl ? 'Endpoint MCP de Google Maps guardado' : 'Configuración MCP limpiada');
    });

    document.getElementById('btnTestMcp')?.addEventListener('click', async () => {
      window.MicoMapsMCP.saveMcpConfig({ mcpUrl: urlInp?.value, mcpToken: tokInp?.value });
      if (log) log.textContent = 'Probando handshake JSON-RPC 2.0 (tools/list) con el servidor MCP…';
      try {
        const res = await window.MicoMapsMCP.testMcpConnection();
        if (badge) {
          badge.textContent = `✅ MCP Conectado (${res.toolsCount} tools)`;
          badge.classList.add('connected');
        }
        if (log) log.textContent = `✅ Conectado a MCP Google Maps. Herramientas detectadas: ${res.toolNames.join(', ') || 'OK'}.`;
        showToast('Servidor MCP de Google Maps conectado');
      } catch (err) {
        if (log) log.textContent = `⚠️ ${err.message} — La app seguirá usando Google Maps Deep Links + Nominatim/OSRM como respaldo automático.`;
        showToast('No se pudo conectar al endpoint MCP (usando respaldo)');
      }
    });
  }

  function renderParkingsList() {
    const el = document.getElementById('officialParkingsList');
    if (!el) return;
    el.innerHTML = window.MICO_DATA.coto.officialParkings.map(p => `
      <div class="spot-item">
        <div>
          <div style="font-weight:700;font-size:0.9rem">${p.name}</div>
          <div class="small muted">${p.municipality} · ${p.elevation} · ${p.habitats.join(', ')}</div>
          <div class="spot-meta">${p.speciesHint}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.35rem;flex-shrink:0">
          <button class="btn btn-outline btn-sm" data-fly="${p.lat},${p.lon}">Ver mapa</button>
          <a class="btn btn-primary btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Maps ↗</a>
        </div>
      </div>`).join('');

    el.querySelectorAll('[data-fly]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [lat, lon] = btn.getAttribute('data-fly').split(',').map(Number);
        window.MicoMap.focusCoords(lat, lon, 14);
        document.getElementById('cotoMap')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  function renderPrivateSpotsList() {
    const el = document.getElementById('privateSpotsList');
    const countEl = document.getElementById('spotsCountNum');
    if (!el) return;
    const spots = window.MicoMap.loadSpots();
    if (countEl) countEl.textContent = String(spots.length);

    if (!spots.length) {
      el.innerHTML = `<p class="small muted">Aún no has importado tus marcadores de Google Maps (El Cabrío) ni guardado setales GPS. Pega tus enlaces arriba o sube tu archivo KML/JSON.</p>`;
      return;
    }

    el.innerHTML = spots.map(s => `
      <div class="spot-item">
        <div>
          <div style="font-weight:700;font-size:0.92rem">${s.species.toLowerCase().includes('perretxico') ? '🌼' : '🍄'} ${escapeHtml(s.species)} ${s.weightKg ? `<span class="mini-tag">${s.weightKg} kg</span>` : ''} ${s.source === 'google-maps' ? '<span class="mini-tag">Google Maps</span>' : ''}</div>
          <div class="small muted">${escapeHtml(s.habitat)} · ${s.date}${s.notes ? ` · ${escapeHtml(s.notes)}` : ''}</div>
          <div class="spot-meta">${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}</div>
        </div>
        <div style="display:flex;gap:0.35rem;flex-shrink:0">
          <button class="btn btn-outline btn-sm" data-fly-spot="${s.lat},${s.lon}">Mapa</button>
          <button class="btn btn-danger-outline btn-sm" data-del-spot="${s.id}" aria-label="Eliminar setal">✕</button>
        </div>
      </div>`).join('');

    el.querySelectorAll('[data-fly-spot]').forEach(b => {
      b.addEventListener('click', () => {
        const [lat, lon] = b.getAttribute('data-fly-spot').split(',').map(Number);
        window.MicoMap.focusCoords(lat, lon, 15);
        document.getElementById('cotoMap')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    el.querySelectorAll('[data-del-spot]').forEach(b => {
      b.addEventListener('click', () => {
        window.MicoMap.deleteSpot(b.getAttribute('data-del-spot'));
        renderPrivateSpotsList();
        updateBasketSummary();
        showToast('Setal eliminado');
      });
    });
  }

  function renderCarStatus() {
    const car = window.MicoMap.loadCar();
    const readout = document.getElementById('carCompassReadout');
    const clearBtn = document.getElementById('btnClearCar');
    const compassBtn = document.getElementById('btnCompassCar');
    if (!readout) return;
    if (car) {
      readout.textContent = `🚗 Coche guardado (${car.savedLabel}) · ${car.lat.toFixed(5)}, ${car.lon.toFixed(5)}`;
      if (clearBtn) clearBtn.hidden = false;
      if (compassBtn) compassBtn.hidden = false;
    } else {
      readout.textContent = 'Guarda la posición al aparcar antes de entrar en el hayedo o con niebla.';
      if (clearBtn) clearBtn.hidden = true;
      if (compassBtn) compassBtn.hidden = true;
    }
  }

  function updateBasketSummary() {
    const today = new Date().toISOString().slice(0, 10);
    const todaySpots = window.MicoMap.loadSpots().filter(s => s.date === today);
    const totalKg = todaySpots.reduce((acc, s) => acc + (Number(s.weightKg) || 0), 0);
    const perretxicoKg = todaySpots
      .filter(s => s.species.toLowerCase().includes('perretxico') || s.species.toLowerCase().includes('gambosa'))
      .reduce((acc, s) => acc + (Number(s.weightKg) || 0), 0);

    const limitKg = window.MICO_DATA.coto.limits.recreativoGeneralKg;
    const pct = Math.min(100, Math.round((totalKg / limitKg) * 100));

    const labelEl = document.getElementById('basketTodayKg');
    const barEl = document.getElementById('basketProgressFill');
    const warnEl = document.getElementById('basketQuotaNote');
    if (labelEl) labelEl.textContent = `${totalKg.toFixed(2)} / ${limitKg} kg`;
    if (barEl) {
      barEl.style.width = `${pct}%`;
      barEl.className = 'progress-fill ' + (totalKg > limitKg || perretxicoKg > 2 ? 'danger' : totalKg >= 3 ? 'amber' : '');
    }
    if (warnEl) {
      if (perretxicoKg > 2) warnEl.textContent = `⚠️ Has superado el límite recreativo de 2 kg/día de perretxico (${perretxicoKg.toFixed(2)} kg).`;
      else if (totalKg > limitKg) warnEl.textContent = `⚠️ Superas el cupo recreativo de ${limitKg} kg/día en BU-50008.`;
      else warnEl.textContent = `Cupo recreativo BU-50008: máx. 4 kg/día general · 2 kg/día perretxico.`;
    }
  }

  /* ---------- Vista 5: Coto BU-50008 ---------- */
  function initCotoUI() {
    const tbody = document.getElementById('tariffsTableBody');
    if (tbody) {
      tbody.innerHTML = window.MICO_DATA.coto.tariffs.map(t => `
        <tr>
          <td><strong>${t.tipo}</strong><div class="small muted">${t.validez}</div></td>
          <td class="mono"><strong>${t.recreativo}</strong></td>
          <td class="mono">${t.comercial}</td>
          <td class="small">${t.donde}</td>
        </tr>`).join('');
    }

    const ptsEl = document.getElementById('permitPointsList');
    if (ptsEl) {
      ptsEl.innerHTML = window.MICO_DATA.coto.permitPoints.map(pt => `
        <div class="spot-item">
          <div>
            <div style="font-weight:700;font-size:0.9rem">${pt.name} <span class="mini-tag">${pt.town}</span></div>
            <div class="small muted">${pt.address}</div>
            <div class="small mt-sm" style="margin-top:0.2rem">${pt.note}</div>
          </div>
          <a class="btn btn-outline btn-sm" href="tel:${pt.phone.replace(/\s+/g, '')}" style="flex-shrink:0">📞 ${pt.phone}</a>
        </div>`).join('');
    }

    const rulesEl = document.getElementById('rulesList');
    if (rulesEl) {
      rulesEl.innerHTML = window.MICO_DATA.coto.rules.map(r => `
        <div class="panel" style="padding:0.95rem">
          <h4 style="font-size:0.98rem">${r.title}</h4>
          <p class="small muted mt-sm" style="margin-top:0.3rem">${r.detail}</p>
        </div>`).join('');
    }

    renderChecklist();
    renderPermitWallet();
    document.getElementById('permitForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const permit = {
        holder: document.getElementById('permitHolder').value.trim(),
        code: document.getElementById('permitCode').value.trim(),
        type: document.getElementById('permitType').value,
        validUntil: document.getElementById('permitValidUntil').value
      };
      localStorage.setItem(PERMIT_KEY, JSON.stringify(permit));
      renderPermitWallet();
      showToast('Permiso BU-50008 guardado en tu cartera offline');
    });
  }

  function renderPermitWallet() {
    const saved = JSON.parse(localStorage.getItem(PERMIT_KEY) || 'null');
    const card = document.getElementById('permitCardDisplay');
    if (!card) return;
    if (!saved || !saved.code) {
      card.innerHTML = `
        <div class="mono small" style="color:#efd08d">CARTERA OFFLINE · COTO BU-50008</div>
        <div class="permit-code">SIN PERMISO GUARDADO</div>
        <p class="small" style="opacity:0.86">Guarda aquí tu número de permiso y fecha de validez para consultarlo sin cobertura.</p>`;
      return;
    }

    document.getElementById('permitHolder').value = saved.holder || '';
    document.getElementById('permitCode').value = saved.code || '';
    document.getElementById('permitType').value = saved.type || 'Recreativo Diario';
    document.getElementById('permitValidUntil').value = saved.validUntil || '';

    const expired = saved.validUntil && saved.validUntil < new Date().toISOString().slice(0, 10);
    card.innerHTML = `
      <div class="mono small" style="color:#efd08d">COTO MICOLÓGICO BU-50008 · LA ENGAÑA - MERINDADES NORTE</div>
      <div class="permit-code">${escapeHtml(saved.code)}</div>
      <div style="font-size:0.9rem;font-weight:600">${escapeHtml(saved.holder || 'Recolector autorizado')} · ${escapeHtml(saved.type)}</div>
      <div class="small mt-sm" style="margin-top:0.35rem;color:${expired ? '#ffb4ab' : '#b7e4c7'}">
        ${saved.validUntil ? (expired ? `⚠️ Caducado el ${saved.validUntil}` : `✓ Vigente hasta ${saved.validUntil}`) : 'Recuerda llevar también tu DNI'}
      </div>`;
  }

  function renderChecklist() {
    const el = document.getElementById('fieldChecklist');
    if (!el) return;
    const state = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}');
    el.innerHTML = window.MICO_DATA.coto.checklist.map(item => {
      const checked = Boolean(state[item.id]);
      return `<label class="checklist-item ${checked ? 'done' : ''}">
        <input type="checkbox" data-check-id="${item.id}" ${checked ? 'checked' : ''}>
        <span>${item.label}</span>
      </label>`;
    }).join('');

    el.querySelectorAll('[data-check-id]').forEach(cb => {
      cb.addEventListener('change', () => {
        const cur = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}');
        cur[cb.getAttribute('data-check-id')] = cb.checked;
        localStorage.setItem(CHECKLIST_KEY, JSON.stringify(cur));
        cb.closest('.checklist-item').classList.toggle('done', cb.checked);
      });
    });
  }

  /* ---------- Utilidades ---------- */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('appToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }
})();
