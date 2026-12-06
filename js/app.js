/**
 * MicoMerindades IA — Controlador Principal de la PWA
 * Bercedo · Espinosa de los Monteros · Coto Micológico BU-50008
 */

(() => {
  const PERMIT_KEY = 'mico_permit_wallet_v1';
  const CHECKLIST_KEY = 'mico_checklist_v1';
  const THEME_KEY = 'mico_theme_v1';
  const MONTHS_SHORT = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  let deferredInstallPrompt = null;
  let activeEdibilityFilter = 'all';
  let activeHabitatFilter = 'all';
  let searchQuery = '';

  /* ---------- Inicialización ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initPWA();
    renderWeather(window.MicoWeather.getStation());
    renderSeasonalPicks();
    initScannerUI();
    initCatalogUI();
    initMapUI();
    initCotoUI();
    updateBasketSummary();

    // Abrir vista inicial por hash si viene de un shortcut PWA
    const initialTab = location.hash.replace('#', '') || 'inicio';
    switchView(initialTab, false);
  });

  /* ---------- Tema (Día Botánico / Modo Monte OLED) ---------- */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'dia';
    applyTheme(saved);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'monte' ? 'dia' : 'monte';
        applyTheme(next);
        showToast(next === 'monte' ? 'Modo Monte (OLED) activado' : 'Modo Día Botánico activado');
      });
    }
  }

  function applyTheme(mode) {
    if (mode === 'monte') {
      document.documentElement.setAttribute('data-theme', 'monte');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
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

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          installBtn.hidden = true;
          showToast('MicoMerindades IA instalada en tu dispositivo');
        }
        deferredInstallPrompt = null;
      });
    }

    window.addEventListener('online', () => showToast('Conexión recuperada · Datos actualizables'));
    window.addEventListener('offline', () => showToast('Modo sin cobertura · Guía y setales disponibles offline'));
  }

  /* ---------- Navegación SPA ---------- */
  function initNavigation() {
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => {
        const target = el.getAttribute('data-nav');
        switchView(target, true);
      });
    });

    window.addEventListener('hashchange', () => {
      const tab = location.hash.replace('#', '') || 'inicio';
      switchView(tab, false);
    });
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
          showToast(`Coordenadas seleccionadas en el mapa: ${coords.lat}, ${coords.lon}`);
        }
      });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------- Vista 1: Inicio, Clima y Fructificación ---------- */
  async function renderWeather(stationKey) {
    document.querySelectorAll('[data-station]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-station') === stationKey);
    });

    const statusEl = document.getElementById('weatherStatusNote');
    if (statusEl) statusEl.textContent = 'Consultando pluviometría y temperatura de los últimos 14 días…';

    const data = await window.MicoWeather.fetchStation(stationKey);
    const { station, current, rain14d, rain7d, avgTemp14d, frostNights, past14Days, forecast, indices, offline, isEstimate } = data;

    document.getElementById('stationNameDisplay').textContent = `${station.name} (${station.elevation} m)`;
    document.getElementById('stationZoneNote').textContent = station.zoneNote;

    const ring = document.getElementById('fruitingScoreRing');
    ring.className = 'score-ring ' + indices.level;
    document.getElementById('fruitingScoreNum').textContent = indices.overall;
    document.getElementById('fruitingVerdict').textContent = indices.verdict;
    document.getElementById('fruitingAdvice').textContent = indices.advice;

    document.getElementById('metricRain14').textContent = `${rain14d} mm`;
    document.getElementById('metricTempNow').textContent = `${current.temp} °C`;
    document.getElementById('metricHumidity').textContent = `${current.humidity}%`;
    document.getElementById('metricFrost').textContent = frostNights > 0 ? `${frostNights} noches` : '0 heladas';

    if (statusEl) {
      const timeStr = new Date(data.savedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      statusEl.textContent = isEstimate
        ? 'Modo offline inicial · Estimación estacional de referencia (conéctate para datos en vivo)'
        : offline
          ? `Datos en caché offline (${timeStr}) · ${current.wmo.icon} ${current.wmo.text}`
          : `En vivo vía Open-Meteo (${timeStr}) · ${current.wmo.icon} ${current.wmo.text} · Viento ${current.wind} km/h · Lluvia 7d: ${rain7d} mm · Media 14d: ${avgTemp14d} °C`;
    }

    // Gráfico de lluvia 14 días
    const maxRain = Math.max(12, ...past14Days.map(d => d.rain));
    const rainChartEl = document.getElementById('rainChart14d');
    rainChartEl.innerHTML = past14Days.map(d => {
      const pct = Math.max(4, Math.round((d.rain / maxRain) * 100));
      const dayNum = d.date.slice(8, 10);
      return `<div class="rain-col" title="${d.date}: ${d.rain} mm (${d.tMin}°/${d.tMax}°)">
        <div class="rain-bar-track"><div class="rain-bar" style="height:${d.rain > 0 ? pct : 3}%"></div></div>
        <span class="rain-day">${dayNum}</span>
      </div>`;
    }).join('');

    // Barras por hábitat
    const habEl = document.getElementById('habitatIndices');
    const habMeta = {
      Hayedo: 'Alto el Caballo · La Cubilla · Cerneja',
      Robledal: 'Montija · Sotoscueva · laderas sur',
      Pinar: 'Pinar de Dosante · La Naviciada · Valdeporres',
      Pradera: 'Campas de Bercedo · bordes de espino'
    };
    habEl.innerHTML = Object.entries(indices.habitats).map(([name, val]) => {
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
    const fEl = document.getElementById('forecastStrip');
    fEl.innerHTML = forecast.map((d, idx) => {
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
    if (stationBtn) {
      renderWeather(stationBtn.getAttribute('data-station'));
    }
  });

  function renderSeasonalPicks() {
    const month = new Date().getMonth() + 1;
    const container = document.getElementById('seasonalPicksGrid');
    if (!container) return;

    const inSeason = window.MICO_DATA.species.filter(s => s.months.includes(month) && s.edibility !== 'mortal' && s.edibility !== 'toxica');
    const picks = inSeason.length >= 3
      ? inSeason.slice(0, 3)
      : window.MICO_DATA.species.filter(s => ['boletus-edulis', 'lactarius-deliciosus', 'calocybe-gambosa'].includes(s.id));

    const monthName = new Date().toLocaleDateString('es-ES', { month: 'long' });
    const titleEl = document.getElementById('seasonalTitle');
    if (titleEl) {
      titleEl.textContent = inSeason.length >= 3
        ? `Especies destacadas en ${monthName}`
        : `Especies emblemáticas de Bercedo y Espinosa`;
    }

    container.innerHTML = picks.map(sp => renderSpeciesCardHtml(sp)).join('');
    bindSpeciesCardClicks(container);
  }

  /* ---------- Vista 2: Escáner IA Dual ---------- */
  function initScannerUI() {
    const fileInput = document.getElementById('scannerFileInput');
    const uploadZone = document.getElementById('uploadZone');
    const previewImg = document.getElementById('scannerPreviewImg');
    const uploadPrompt = document.getElementById('uploadPrompt');
    const colorChipWrap = document.getElementById('detectedColorChipWrap');
    const clearPhotoBtn = document.getElementById('clearPhotoBtn');

    const apiKeyInput = document.getElementById('geminiApiKeyInput');
    const saveKeyBtn = document.getElementById('saveApiKeyBtn');
    const apiKeyStatus = document.getElementById('apiKeyStatus');

    if (apiKeyInput) {
      apiKeyInput.value = window.MicoAIScanner.getApiKey();
      refreshApiKeyStatus();
    }

    function refreshApiKeyStatus() {
      const hasKey = Boolean(window.MicoAIScanner.getApiKey());
      if (apiKeyStatus) {
        apiKeyStatus.textContent = hasKey
          ? 'Clave Gemini guardada localmente en tu dispositivo (Modo Visión IA listo).'
          : 'Sin clave Gemini · Puedes usar la Clave de Campo Offline al 100% sin cobertura.';
      }
    }

    if (saveKeyBtn) {
      saveKeyBtn.addEventListener('click', () => {
        window.MicoAIScanner.setApiKey(apiKeyInput.value);
        refreshApiKeyStatus();
        showToast(apiKeyInput.value.trim() ? 'Clave Gemini guardada localmente' : 'Clave eliminada');
      });
    }

    if (uploadZone && fileInput) {
      uploadZone.addEventListener('click', (e) => {
        if (e.target.closest('#clearPhotoBtn')) return;
        fileInput.click();
      });

      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        try {
          const info = await window.MicoAIScanner.processImageFile(file);
          previewImg.src = info.previewUrl;
          previewImg.hidden = false;
          uploadPrompt.hidden = true;
          clearPhotoBtn.hidden = false;

          const rgbCss = `rgb(${info.rgb.r}, ${info.rgb.g}, ${info.rgb.b})`;
          colorChipWrap.innerHTML = `<span class="color-swatch-chip">
            <span class="swatch-dot" style="background:${rgbCss}"></span>
            Tono dominante detectado: ${info.colorHint.label}
          </span>`;

          // Preseleccionar color en la clave de campo
          const capSelect = document.getElementById('traitCapColor');
          if (capSelect) capSelect.value = info.colorHint.id;

          runOfflineIdentification();
          showToast('Foto analizada localmente · Revisa la clave de campo o lanza Gemini Vision');
        } catch (err) {
          showToast(err.message);
        }
      });
    }

    if (clearPhotoBtn) {
      clearPhotoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.MicoAIScanner.clearImage();
        fileInput.value = '';
        previewImg.hidden = true;
        uploadPrompt.hidden = false;
        clearPhotoBtn.hidden = true;
        colorChipWrap.innerHTML = '';
        document.getElementById('geminiResultBox').innerHTML = '';
      });
    }

    ['traitHymenium', 'traitHabitat', 'traitCapColor', 'traitRing', 'traitVolva', 'traitBruising'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', runOfflineIdentification);
    });

    const resetTraitsBtn = document.getElementById('resetTraitsBtn');
    if (resetTraitsBtn) {
      resetTraitsBtn.addEventListener('click', () => {
        ['traitHymenium', 'traitHabitat', 'traitCapColor', 'traitRing', 'traitVolva', 'traitBruising'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = 'cualquiera';
        });
        runOfflineIdentification();
      });
    }

    const geminiBtn = document.getElementById('runGeminiBtn');
    if (geminiBtn) {
      geminiBtn.addEventListener('click', async () => {
        const resultBox = document.getElementById('geminiResultBox');
        if (!window.MicoAIScanner.hasImage()) {
          showToast('Sube o haz una foto de la seta primero');
          return;
        }
        if (!window.MicoAIScanner.getApiKey()) {
          const details = document.getElementById('geminiConfigDetails');
          if (details) details.open = true;
          showToast('Añade tu clave API de Google Gemini en la sección de configuración');
          return;
        }

        geminiBtn.disabled = true;
        geminiBtn.textContent = 'Analizando fotografía con IA…';
        resultBox.innerHTML = `<div class="panel mt-md"><p class="small muted">Consultando a Gemini Vision con contexto micológico de Coto BU-50008…</p></div>`;

        try {
          const ai = await window.MicoAIScanner.analyzeWithGemini(readFieldCriteria());
          const danger = ['mortal', 'toxica'].includes(ai.comestibilidad);
          resultBox.innerHTML = `
            <div class="panel mt-md" style="border-color:${danger ? 'var(--danger)' : 'var(--forest-mid)'};background:${danger ? 'var(--danger-bg)' : 'var(--surface)'}">
              <div class="panel-header" style="margin-bottom:0.5rem">
                <div>
                  <span class="mono small" style="color:var(--forest-mid);font-weight:700">ANÁLISIS GEMINI VISION IA</span>
                  <h3 style="margin-top:0.2rem">${escapeHtml(ai.especie_probable || 'Sin determinar')}</h3>
                </div>
                <span class="badge ${danger ? 'badge-mortal' : 'badge-excelente'}">${ai.confianza_pct ?? '?'}% · ${escapeHtml(ai.etiqueta_comestibilidad || ai.comestibilidad)}</span>
              </div>
              <p class="small"><strong>Rasgos observados:</strong></p>
              <ul class="detail-list">${(ai.rasgos_observados || []).map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
              ${(ai.confusiones_peligrosas && ai.confusiones_peligrosas.length) ? `
                <p class="small" style="color:var(--danger)"><strong>⚠️ Confusiones peligrosas a descartar:</strong></p>
                <ul class="detail-list">${ai.confusiones_peligrosas.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
              <p class="small"><strong>Consejo de seguridad:</strong> ${escapeHtml(ai.consejo_campo || 'Verifica siempre presencialmente con un micólogo antes de consumir.')}</p>
            </div>`;
        } catch (err) {
          resultBox.innerHTML = `<div class="safety-banner mt-md"><div><strong>No se pudo completar el análisis online:</strong> ${escapeHtml(err.message)}. Usa los resultados de la Clave de Campo Offline debajo.</div></div>`;
        } finally {
          geminiBtn.disabled = false;
          geminiBtn.textContent = '✨ Analizar foto con Gemini Vision IA';
        }
      });
    }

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
    const criteria = readFieldCriteria();
    const { top, dangerAlert } = window.MicoAIScanner.runOfflineMatch(criteria);

    let html = '';
    if (dangerAlert) {
      html += `<div class="safety-banner" style="margin-bottom:0.85rem">
        <span>☠️</span>
        <div><strong>ALERTA DE SEGURIDAD:</strong> Tus rasgos coinciden con al menos una especie <strong>tóxica o mortal</strong> presente en Bercedo/Espinosa. Revisa láminas, anillo y base del pie antes de tocar o recolectar.</div>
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
    const searchInput = document.getElementById('speciesSearch');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderCatalog();
      });
    }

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
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('#closeSpeciesModal')) {
          backdrop.classList.remove('open');
        }
      });
    }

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
    const media = sp.image
      ? `<img src="${sp.image}" alt="${sp.common}" loading="lazy">`
      : renderBotanicalSvg(sp, 320, 240);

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
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
  }

  function openSpeciesModal(id) {
    const sp = window.MICO_DATA.species.find(s => s.id === id);
    if (!sp) return;

    const modalContent = document.getElementById('speciesModalContent');
    const heroHtml = sp.image
      ? `<img src="${sp.image}" alt="${sp.common}">`
      : renderBotanicalSvg(sp, 540, 260);

    const calHtml = MONTHS_SHORT.map((m, idx) =>
      `<div class="month-cell ${sp.months.includes(idx + 1) ? 'active' : ''}">${m}</div>`
    ).join('');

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
          <div class="small"><strong>🌲 En Bercedo / Espinosa (BU-50008):</strong> ${sp.merindadesNote}</div>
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

  /**
   * Ilustraciones botánicas vectoriales anatómicas para especies sin lámina acuarela.
   */
  function renderBotanicalSvg(sp, w = 320, h = 240) {
    const c = sp.svgStyle || { cap: '#8c5328', capDark: '#5b3316', stipe: '#e8dcc4', gills: '#f2e8c9', shape: 'convex' };
    let body = '';

    if (c.shape === 'boletus') {
      body = `
        <path d="M132 135 C124 162, 118 192, 134 205 C148 214, 174 214, 188 205 C204 192, 198 162, 190 135 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.5"/>
        <path d="M138 148 Q160 156 182 148 M136 164 Q160 172 184 164 M142 180 Q160 187 178 180" stroke="#7d6448" stroke-width="1.2" opacity="0.45" fill="none"/>
        <ellipse cx="160" cy="133" rx="68" ry="18" fill="${c.gills}" stroke="#3b2f24" stroke-width="2.2"/>
        <path d="M88 132 C88 64, 232 64, 232 132 C205 120, 115 120, 88 132 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.6"/>
        <path d="M108 106 C132 76, 190 76, 214 106" stroke="#fff" stroke-width="3" opacity="0.18" fill="none" stroke-linecap="round"/>`;
    } else if (c.shape === 'amanita' || c.shape === 'amanita-spotted') {
      const spots = c.shape === 'amanita-spotted'
        ? `<circle cx="122" cy="95" r="6" fill="#fffdf8"/><circle cx="152" cy="78" r="7" fill="#fffdf8"/><circle cx="186" cy="88" r="6.5" fill="#fffdf8"/><circle cx="204" cy="108" r="5" fill="#fffdf8"/><circle cx="140" cy="106" r="5" fill="#fffdf8"/><circle cx="174" cy="107" r="5.5" fill="#fffdf8"/>`
        : '';
      body = `
        <path d="M148 118 L144 200 L176 200 L172 118 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/>
        <path d="M145 144 Q160 158 175 144 L182 162 Q160 170 138 162 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2"/>
        <path d="M134 185 C132 212, 188 212, 186 185 L178 176 L172 192 L160 178 L148 192 L142 176 Z" fill="#f7f4ec" stroke="#3b2f24" stroke-width="2.2"/>
        <ellipse cx="160" cy="120" rx="70" ry="15" fill="${c.gills}" stroke="#3b2f24" stroke-width="2"/>
        <path d="M88 120 C92 58, 228 58, 232 120 C195 110, 125 110, 88 120 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.6"/>
        ${spots}`;
    } else if (c.shape === 'parasol') {
      body = `
        <path d="M153 108 L150 206 C150 214, 170 214, 170 206 L167 108 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.2"/>
        <path d="M151 142 L169 146 M151 158 L169 154 M150 174 L170 178 M150 190 L170 186" stroke="#533d28" stroke-width="2.2"/>
        <ellipse cx="160" cy="130" rx="16" ry="5" fill="#f7f4ec" stroke="#3b2f24" stroke-width="2"/>
        <ellipse cx="160" cy="108" rx="82" ry="14" fill="${c.gills}" stroke="#3b2f24" stroke-width="2"/>
        <path d="M76 108 C88 68, 140 72, 160 58 C180 72, 232 68, 244 108 C200 100, 120 100, 76 108 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/>
        <ellipse cx="160" cy="68" rx="18" ry="8" fill="${c.capDark}"/>
        <ellipse cx="122" cy="86" rx="11" ry="4" fill="${c.capDark}" opacity="0.75"/>
        <ellipse cx="198" cy="86" rx="11" ry="4" fill="${c.capDark}" opacity="0.75"/>`;
    } else if (c.shape === 'trumpet') {
      body = `
        <path d="M148 205 C146 165, 134 125, 102 88 C122 72, 198 72, 218 88 C186 125, 174 165, 172 205 Z" fill="${c.gills}" stroke="#1c1b1a" stroke-width="2.5"/>
        <ellipse cx="160" cy="88" rx="56" ry="18" fill="${c.capDark}" stroke="#1c1b1a" stroke-width="2.5"/>
        <ellipse cx="160" cy="90" rx="34" ry="10" fill="#101010"/>`;
    } else if (c.shape === 'morel') {
      body = `
        <path d="M144 148 L140 205 C146 212, 174 212, 180 205 L176 148 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/>
        <path d="M122 146 C112 102, 134 52, 160 48 C186 52, 208 102, 198 146 C182 158, 138 158, 122 146 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/>
        <g fill="${c.capDark}" opacity="0.75">
          <ellipse cx="152" cy="76" rx="9" ry="11"/><ellipse cx="172" cy="82" rx="8" ry="10"/>
          <ellipse cx="140" cy="104" rx="9" ry="12"/><ellipse cx="162" cy="108" rx="10" ry="12"/><ellipse cx="182" cy="108" rx="8" ry="11"/>
          <ellipse cx="146" cy="134" rx="10" ry="9"/><ellipse cx="172" cy="134" rx="10" ry="9"/>
        </g>`;
    } else if (c.shape === 'spines') {
      body = `
        <path d="M144 132 L140 202 C148 210, 172 210, 180 202 L176 132 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/>
        <path d="M104 128 L108 143 M116 130 L120 146 M128 132 L131 148 M140 133 L142 149 M178 133 L180 149 M190 132 L193 148 M202 130 L206 146 M214 128 L218 143" stroke="#9e7f52" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M90 124 C92 78, 148 72, 166 78 C196 74, 232 90, 228 124 C200 134, 120 134, 90 124 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/>`;
    } else {
      const ringSvg = c.shape === 'small-ring'
        ? `<path d="M147 148 Q160 156 173 148" stroke="#3b2f24" stroke-width="2.6" fill="none"/>`
        : '';
      body = `
        <path d="M146 122 L142 202 C149 210, 171 210, 178 202 L174 122 Z" fill="${c.stipe}" stroke="#3b2f24" stroke-width="2.4"/>
        ${ringSvg}
        <ellipse cx="160" cy="122" rx="66" ry="15" fill="${c.gills}" stroke="#3b2f24" stroke-width="2"/>
        <path d="M92 122 C96 68, 224 68, 228 122 C192 114, 128 114, 92 122 Z" fill="${c.cap}" stroke="#3b2f24" stroke-width="2.5"/>`;
    }

    return `<svg viewBox="0 0 320 240" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${sp.common}" style="max-width:100%;height:auto;display:block">
      <rect width="320" height="240" fill="#f7f4ec"/>
      <ellipse cx="160" cy="208" rx="76" ry="10" fill="#d9d1be" opacity="0.65"/>
      <path d="M108 208 Q126 192 142 206 Q160 194 178 206 Q196 192 212 208" stroke="#5b7a4a" stroke-width="2.2" fill="none" opacity="0.65"/>
      ${body}
    </svg>`;
  }

  /* ---------- Vista 4: Mapa BU-50008, Setales GPS y Coche ---------- */
  function initMapUI() {
    renderParkingsList();
    renderPrivateSpotsList();
    renderCarStatus();

    // Poblar desplegable de especies para el formulario de setales
    const spSelect = document.getElementById('spotSpeciesSelect');
    if (spSelect) {
      const edible = window.MICO_DATA.species.filter(s => s.edibility === 'excelente' || s.edibility === 'comestible');
      spSelect.innerHTML = edible.map(s => `<option value="${s.common}">${s.common} (${s.scientific})</option>`).join('') + `<option value="Otra especie">Otra especie</option>`;
    }

    document.getElementById('btnGpsHere')?.addEventListener('click', async () => {
      try {
        const c = await window.MicoMap.locateUser();
        document.getElementById('spotLat').value = c.lat;
        document.getElementById('spotLon').value = c.lon;
        showToast(`GPS fijado (±${c.accuracy} m${c.altitude ? ` · ${c.altitude} m alt.` : ''})`);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('btnSaveCar')?.addEventListener('click', async () => {
      try {
        const c = await window.MicoMap.locateUser();
        const car = {
          lat: c.lat,
          lon: c.lon,
          savedLabel: new Date().toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        };
        window.MicoMap.saveCar(car);
        window.MicoMap.renderCarMarker();
        renderCarStatus();
        showToast('Ubicación del coche guardada');
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('btnCompassCar')?.addEventListener('click', async () => {
      const car = window.MicoMap.loadCar();
      if (!car) return showToast('Guarda primero la ubicación de tu coche');
      try {
        const me = await window.MicoMap.locateUser();
        const nav = window.MicoMap.distanceAndBearing(me.lat, me.lon, car.lat, car.lon);
        const distStr = nav.distM >= 1000 ? `${(nav.distM / 1000).toFixed(2)} km` : `${nav.distM} m`;
        document.getElementById('carCompassReadout').textContent = `🧭 Coche a ${distStr} · Rumbo ${nav.brng}° (${nav.cardinal})`;
      } catch (err) {
        showToast(err.message);
      }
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
        showToast('Pulsa "Usar mi GPS" o toca un punto del mapa para obtener coordenadas');
        return;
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
      document.getElementById('spotWeight').value = '0.5';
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
      showToast('Copia de seguridad JSON exportada');
    });

    const importInput = document.getElementById('importSpotsInput');
    document.getElementById('btnImportJson')?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const total = window.MicoMap.importJSON(reader.result);
          renderPrivateSpotsList();
          updateBasketSummary();
          showToast(`Importación completada · Total ${total} setales`);
        } catch (err) {
          showToast('Error al importar JSON: ' + err.message);
        }
      };
      reader.readAsText(file);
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
          <a class="btn btn-primary btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Ruta ↗</a>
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
    if (!el) return;
    const spots = window.MicoMap.loadSpots();
    if (!spots.length) {
      el.innerHTML = `<p class="small muted">Aún no has guardado ningún setal. Toca el mapa o pulsa "Usar mi GPS" para registrar tu primer punto privado.</p>`;
      return;
    }

    el.innerHTML = spots.map(s => `
      <div class="spot-item">
        <div>
          <div style="font-weight:700;font-size:0.92rem">🍄 ${escapeHtml(s.species)} <span class="mini-tag">${s.weightKg} kg</span></div>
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
      if (perretxicoKg > 2) {
        warnEl.textContent = `⚠️ Has superado el límite recreativo de 2 kg/día de perretxico (${perretxicoKg.toFixed(2)} kg).`;
      } else if (totalKg > limitKg) {
        warnEl.textContent = `⚠️ Superas el cupo recreativo de ${limitKg} kg/día en BU-50008.`;
      } else {
        warnEl.textContent = `Cupo recreativo BU-50008: máx. 4 kg/día general · 2 kg/día perretxico.`;
      }
    }
  }

  /* ---------- Vista 5: Coto BU-50008, Cartera de Permiso y Normativa ---------- */
  function initCotoUI() {
    // Tarifas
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

    // Puntos de venta Bercedo / Espinosa / Merindades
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

    // Normativa Decreto 31/2017
    const rulesEl = document.getElementById('rulesList');
    if (rulesEl) {
      rulesEl.innerHTML = window.MICO_DATA.coto.rules.map(r => `
        <div class="panel" style="padding:0.95rem">
          <h4 style="font-size:0.98rem">${r.title}</h4>
          <p class="small muted mt-sm" style="margin-top:0.3rem">${r.detail}</p>
        </div>`).join('');
    }

    // Checklist persistente
    renderChecklist();

    // Cartera de permiso digital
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
        <p class="small" style="opacity:0.86">Guarda aquí tu número de permiso y fecha de validez para consultarlo al instante en el monte sin cobertura.</p>`;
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 3100);
  }
})();
