/**
 * MicoMerindades IA — Mapa Topográfico BU-50008, Rutas Ida y Vuelta, Radar Lluvia en Vivo y Setales Privados
 * 100% privacidad local: tus setales de Perretxico y marcadores de Google Maps nunca salen de tu dispositivo.
 */

window.MicoMap = (() => {
  const SPOTS_KEY = 'mico_private_spots_v1';
  const CAR_KEY = 'mico_parked_car_v1';

  let map = null;
  let initialized = false;
  let parkingLayer = null;
  let permitLayer = null;
  let spotLayer = null;
  let perretxicoZoneLayer = null;
  let routeLayer = null;
  let radarLayer = null;
  let carMarker = null;
  let userMarker = null;
  let originMarker = null;
  let layerControl = null;

  function loadSpots() {
    try {
      return JSON.parse(localStorage.getItem(SPOTS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveSpots(spots) {
    localStorage.setItem(SPOTS_KEY, JSON.stringify(spots));
  }

  function loadCar() {
    try {
      return JSON.parse(localStorage.getItem(CAR_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function saveCar(car) {
    if (car) localStorage.setItem(CAR_KEY, JSON.stringify(car));
    else localStorage.removeItem(CAR_KEY);
  }

  function init(containerId, onSelectCoords) {
    if (initialized && map) {
      setTimeout(() => map.invalidateSize(), 120);
      return;
    }
    const el = document.getElementById(containerId);
    if (!el || typeof L === 'undefined') return;

    map = L.map(containerId, {
      center: [43.090, -3.505],
      zoom: 12,
      zoomControl: true
    });

    const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      attribution: '© OpenTopoMap (CC-BY-SA) · Datos OSM'
    });

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    });

    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      attribution: '© Esri Satélite'
    });

    topo.addTo(map);

    parkingLayer = L.layerGroup().addTo(map);
    permitLayer = L.layerGroup();
    spotLayer = L.layerGroup().addTo(map);
    perretxicoZoneLayer = L.layerGroup().addTo(map);
    routeLayer = L.layerGroup().addTo(map);

    layerControl = L.control.layers(
      { 'Topográfico Monte': topo, 'Satélite Aéreo': sat, 'Mapa Estándar': osm },
      {
        '🥾 Ruta Ida y Vuelta': routeLayer,
        '🍄 Mis Setales (Google Maps/GPS)': spotLayer,
        '🌼 Sector Perretxico (El Cabrío)': perretxicoZoneLayer,
        '🅿️ Aparcamientos BU-50008': parkingLayer,
        '🎫 Puntos de Permiso': permitLayer
      },
      { position: 'topright' }
    ).addTo(map);

    renderOfficialParkings();
    renderPermitPoints();
    renderPerretxicoZones();
    renderPrivateSpots();
    renderCarMarker();
    attachLiveRainRadar();

    map.on('click', (e) => {
      const coords = { lat: Number(e.latlng.lat.toFixed(5)), lon: Number(e.latlng.lng.toFixed(5)) };
      if (typeof onSelectCoords === 'function') onSelectCoords(coords);
    });

    initialized = true;
    setTimeout(() => map.invalidateSize(), 180);
  }

  /**
   * Añade capa opcional de Radar de Lluvia en Tiempo Real (RainViewer) sobre el mapa.
   */
  async function attachLiveRainRadar() {
    if (!map || !window.MicoWeather?.fetchRainRadarTileUrl) return;
    const info = await window.MicoWeather.fetchRainRadarTileUrl();
    if (!info) return;
    if (radarLayer) map.removeLayer(radarLayer);
    radarLayer = L.tileLayer(info.tileUrl, {
      opacity: 0.55,
      maxNativeZoom: 7,
      maxZoom: 17,
      attribution: 'Radar lluvia © RainViewer'
    });
    if (layerControl) {
      const timeStr = new Date(info.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      layerControl.addOverlay(radarLayer, `🌧️ Radar Lluvia (${timeStr})`);
    }
  }

  function toggleRadar(enable) {
    if (!map || !radarLayer) return false;
    if (enable) {
      if (!map.hasLayer(radarLayer)) radarLayer.addTo(map);
      return true;
    } else {
      if (map.hasLayer(radarLayer)) map.removeLayer(radarLayer);
      return false;
    }
  }

  function makePinIcon(bg, label) {
    return L.divIcon({
      className: 'mico-pin-wrapper',
      html: `<div class="mico-pin" style="background:${bg}">${label}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -16]
    });
  }

  function renderPerretxicoZones() {
    if (!perretxicoZoneLayer) return;
    perretxicoZoneLayer.clearLayers();
    (window.MICO_DATA.perretxicoZones || []).forEach(z => {
      L.circle([z.lat, z.lon], {
        radius: z.radiusM,
        color: '#c2781c',
        fillColor: '#e9c46a',
        fillOpacity: 0.16,
        weight: 2,
        dashArray: '6 4'
      }).bindPopup(`
        <div class="map-popup">
          <div class="popup-tag">SECTOR PRIMAVERA · CALOCYBE GAMBOSA</div>
          <h4>${z.name}</h4>
          <p>${z.description}</p>
          <p class="popup-utm">Importa tus marcadores exactos de Google Maps en el panel inferior para verlos aquí en privado.</p>
        </div>`).addTo(perretxicoZoneLayer);
    });
  }

  function renderOfficialParkings() {
    if (!parkingLayer) return;
    parkingLayer.clearLayers();
    const icon = makePinIcon('#1b4332', 'P');
    window.MICO_DATA.coto.officialParkings.forEach(p => {
      const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
      const html = `
        <div class="map-popup">
          <div class="popup-tag">COTO BU-50008 · ${p.elevation}</div>
          <h4>${p.name}</h4>
          <p class="popup-sub">${p.municipality}</p>
          <p><strong>Hábitat:</strong> ${p.habitats.join(', ')}</p>
          <p><strong>Especies habituales:</strong> ${p.speciesHint}</p>
          <p class="popup-utm">ETRS89 H30: ${p.utm}</p>
          <a href="${gmaps}" target="_blank" rel="noopener" class="popup-btn">Abrir en Google Maps →</a>
        </div>`;
      L.marker([p.lat, p.lon], { icon }).bindPopup(html).addTo(parkingLayer);
    });
  }

  function renderPermitPoints() {
    if (!permitLayer) return;
    permitLayer.clearLayers();
    const icon = makePinIcon('#b87614', '€');
    window.MICO_DATA.coto.permitPoints.forEach(pt => {
      const html = `
        <div class="map-popup">
          <div class="popup-tag">${pt.type} · ${pt.town}</div>
          <h4>${pt.name}</h4>
          <p>${pt.address}</p>
          <p>${pt.note}</p>
          <a href="tel:${pt.phone.replace(/\s+/g, '')}" class="popup-btn">Llamar ${pt.phone}</a>
        </div>`;
      L.marker([pt.lat, pt.lon], { icon }).bindPopup(html).addTo(permitLayer);
    });
  }

  function renderPrivateSpots() {
    if (!spotLayer) return;
    spotLayer.clearLayers();
    loadSpots().forEach(sp => {
      const isPerretxico = (sp.species || '').toLowerCase().includes('perretxico') || (sp.species || '').toLowerCase().includes('gambosa');
      const icon = makePinIcon(isPerretxico ? '#c2781c' : '#8f3d1f', isPerretxico ? '🌼' : '🍄');
      const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${sp.lat},${sp.lon}`;
      const tag = sp.source === 'google-maps' ? 'GOOGLE MAPS · PRIVADO' : 'SETAL GPS PRIVADO';
      const html = `
        <div class="map-popup">
          <div class="popup-tag">${tag} · ${sp.date}</div>
          <h4>${escapeHtml(sp.species)}</h4>
          <p><strong>Hábitat:</strong> ${escapeHtml(sp.habitat)}${sp.weightKg ? ` · <strong>Peso:</strong> ${sp.weightKg} kg` : ''}</p>
          ${sp.notes ? `<p>${escapeHtml(sp.notes)}</p>` : ''}
          <p class="popup-utm">${sp.lat.toFixed(5)}, ${sp.lon.toFixed(5)}</p>
          <a href="${gmaps}" target="_blank" rel="noopener" class="popup-btn">Ir con Google Maps →</a>
        </div>`;
      L.marker([sp.lat, sp.lon], { icon }).bindPopup(html).addTo(spotLayer);
    });
  }

  /**
   * Dibuja una ruta completa de IDA Y VUELTA sobre el mapa:
   * - Línea discontinua ámbar: aproximación en coche desde dirección/ubicación elegida al inicio (ida y vuelta)
   * - Línea continua verde bosque: recorrido micológico a pie ida y vuelta / circular
   */
  function drawRoundTripRoute({ route, origin, approach }) {
    if (!map || !routeLayer) return;
    routeLayer.clearLayers();
    if (originMarker) {
      map.removeLayer(originMarker);
      originMarker = null;
    }

    const boundsPts = [];

    // 1. Tramo aproximación desde punto de partida (si difiere del trailhead)
    if (origin && approach?.geometry?.length >= 2) {
      L.polyline(approach.geometry, {
        color: '#c2781c',
        weight: 4,
        opacity: 0.88,
        dashArray: '8 8'
      }).bindTooltip(`Acceso ida y vuelta: ${approach.roundTripKm} km · ${approach.roundTripMin} min`).addTo(routeLayer);

      originMarker = L.marker([origin.lat, origin.lon], { icon: makePinIcon('#264653', '🚩') })
        .bindPopup(`<div class="map-popup"><div class="popup-tag">PUNTO DE PARTIDA / REGRESO</div><h4>${escapeHtml(origin.label)}</h4><p>Salida y llegada de tu ruta ida y vuelta.</p></div>`)
        .addTo(routeLayer);

      approach.geometry.forEach(pt => boundsPts.push(pt));
    }

    // 2. Recorrido micológico a pie ida y vuelta
    const wpts = route.waypoints || [];
    if (wpts.length >= 2) {
      const latlngs = wpts.map(w => [w.lat, w.lon]);
      L.polyline(latlngs, {
        color: '#193829',
        weight: 5,
        opacity: 0.92
      }).bindTooltip(`${route.name} (${route.distanceKm} km ida y vuelta)`).addTo(routeLayer);

      wpts.forEach((w, idx) => {
        // Evitar duplicar pin en el último punto si coincide con el primero
        if (idx === wpts.length - 1 && idx > 0 && w.lat === wpts[0].lat && w.lon === wpts[0].lon) return;
        const label = idx === 0 ? 'I/V' : String(idx);
        const bg = idx === 0 ? '#1d6b42' : '#28563f';
        L.marker([w.lat, w.lon], { icon: makePinIcon(bg, label) })
          .bindPopup(`<div class="map-popup"><div class="popup-tag">HITO ${idx === 0 ? 'SALIDA / LLEGADA' : idx}</div><h4>${escapeHtml(w.name)}</h4><p>${escapeHtml(route.name)}</p></div>`)
          .addTo(routeLayer);
        boundsPts.push([w.lat, w.lon]);
      });
    }

    if (boundsPts.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPts), { padding: [36, 36] });
    }
  }

  function renderCarMarker() {
    if (!map) return;
    if (carMarker) { map.removeLayer(carMarker); carMarker = null; }
    const car = loadCar();
    if (!car) return;
    const icon = makePinIcon('#264653', '🚗');
    const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${car.lat},${car.lon}`;
    carMarker = L.marker([car.lat, car.lon], { icon })
      .bindPopup(`<div class="map-popup"><div class="popup-tag">TU COCHE APARCADO</div><h4>Ubicación guardada</h4><p>${car.savedLabel}</p><p class="popup-utm">${car.lat.toFixed(5)}, ${car.lon.toFixed(5)}</p><a href="${gmaps}" target="_blank" rel="noopener" class="popup-btn">Volver al coche →</a></div>`)
      .addTo(map);
  }

  function addSpot({ species, habitat, weightKg, notes, lat, lon, source = 'gps' }) {
    const spots = loadSpots();
    const entry = {
      id: 'spot_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      species: (species || 'Setal sin especificar').trim(),
      habitat: habitat || 'Hayedo',
      weightKg: Number(weightKg) || 0,
      notes: (notes || '').trim(),
      lat: Number(lat),
      lon: Number(lon),
      source,
      date: new Date().toISOString().slice(0, 10)
    };
    spots.unshift(entry);
    saveSpots(spots);
    renderPrivateSpots();
    if (map) map.setView([entry.lat, entry.lon], 14);
    return entry;
  }

  function addSpotsBulk(list) {
    const spots = loadSpots();
    let added = 0;
    list.forEach(item => {
      const exists = spots.some(s => Math.abs(s.lat - item.lat) < 0.0001 && Math.abs(s.lon - item.lon) < 0.0001);
      if (exists) return;
      spots.unshift({
        id: 'spot_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
        species: item.species || 'Perretxico / Seta de San Jorge',
        habitat: item.habitat || 'Pradera',
        weightKg: Number(item.weightKg) || 0,
        notes: item.notes || '',
        lat: Number(item.lat),
        lon: Number(item.lon),
        source: item.source || 'google-maps',
        date: new Date().toISOString().slice(0, 10)
      });
      added++;
    });
    saveSpots(spots);
    renderPrivateSpots();
    if (map && list.length) {
      map.fitBounds(L.latLngBounds(list.map(i => [i.lat, i.lon])), { padding: [45, 45], maxZoom: 14 });
    }
    return { added, total: spots.length };
  }

  function deleteSpot(id) {
    const spots = loadSpots().filter(s => s.id !== id);
    saveSpots(spots);
    renderPrivateSpots();
    return spots;
  }

  function focusCoords(lat, lon, zoom = 14) {
    if (map) map.setView([lat, lon], zoom, { animate: true });
  }

  function locateUser() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Tu navegador no soporta GPS.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const coords = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lon: Number(pos.coords.longitude.toFixed(5)),
            accuracy: Math.round(pos.coords.accuracy || 0),
            altitude: pos.coords.altitude ? Math.round(pos.coords.altitude) : null
          };
          if (map) {
            if (userMarker) map.removeLayer(userMarker);
            userMarker = L.circleMarker([coords.lat, coords.lon], {
              radius: 8,
              color: '#ffffff',
              weight: 2.5,
              fillColor: '#2563eb',
              fillOpacity: 0.95
            }).bindTooltip(`Tu posición (±${coords.accuracy} m)`).addTo(map);
            map.setView([coords.lat, coords.lon], 14);
          }
          resolve(coords);
        },
        err => reject(new Error(err.message || 'No se pudo obtener la ubicación GPS.')),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
      );
    });
  }

  function distanceAndBearing(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const toDeg = r => (r * 180) / Math.PI;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    const distM = Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

    const y = Math.sin(dLon) * Math.cos(toRad(lat2));
    const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
    const brng = (Math.round(toDeg(Math.atan2(y, x))) + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    const cardinal = dirs[Math.round(brng / 45) % 8];
    return { distM, brng, cardinal };
  }

  function exportGPX() {
    const spots = loadSpots();
    const wpts = spots.map(s => `  <wpt lat="${s.lat}" lon="${s.lon}">
    <name>${xmlEscape(s.species)}</name>
    <desc>${xmlEscape(`${s.habitat} | ${s.weightKg} kg | ${s.date}${s.notes ? ' | ' + s.notes : ''}`)}</desc>
    <sym>Forest</sym>
  </wpt>`).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="MicoMerindades IA - Coto BU-50008" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>Mis Setales Privados - BU-50008</name></metadata>
${wpts}
</gpx>`;
  }

  function exportJSON() {
    return JSON.stringify({ exportedAt: new Date().toISOString(), coto: 'BU-50008', spots: loadSpots() }, null, 2);
  }

  function importJSON(text) {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : parsed.spots;
    if (!Array.isArray(arr)) throw new Error('Archivo JSON no válido');
    const valid = arr.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number');
    return addSpotsBulk(valid).total;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function xmlEscape(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));
  }

  return {
    init,
    toggleRadar,
    drawRoundTripRoute,
    loadSpots,
    addSpot,
    addSpotsBulk,
    deleteSpot,
    loadCar,
    saveCar,
    renderCarMarker,
    focusCoords,
    locateUser,
    distanceAndBearing,
    exportGPX,
    exportJSON,
    importJSON
  };
})();
