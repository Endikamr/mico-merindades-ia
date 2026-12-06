/**
 * MicoMerindades IA — Mapa Interactivo del Coto BU-50008, Setales GPS Privados y Regreso al Coche
 * 100% privacidad local: tus setales nunca salen de tu dispositivo.
 */

window.MicoMap = (() => {
  const SPOTS_KEY = 'mico_private_spots_v1';
  const CAR_KEY = 'mico_parked_car_v1';

  let map = null;
  let initialized = false;
  let parkingLayer = null;
  let permitLayer = null;
  let spotLayer = null;
  let carMarker = null;
  let userMarker = null;
  let pendingCoords = null;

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
      center: [43.088, -3.555],
      zoom: 11,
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

    topo.addTo(map);

    parkingLayer = L.layerGroup().addTo(map);
    permitLayer = L.layerGroup().addTo(map);
    spotLayer = L.layerGroup().addTo(map);

    L.control.layers(
      { 'Topográfico Monte': topo, 'Mapa Estándar': osm },
      {
        '🅿️ Aparcamientos BU-50008': parkingLayer,
        '🎫 Puntos de Permiso': permitLayer,
        '🍄 Mis Setales Privados': spotLayer
      },
      { position: 'topright' }
    ).addTo(map);

    // Área de referencia aproximada Bercedo / Espinosa / Merindades Norte
    L.circle([43.0956, -3.4426], {
      radius: 1100,
      color: '#2c5e43',
      fillColor: '#2c5e43',
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: '4 4'
    }).bindTooltip('Bercedo (Merindad de Montija)', { direction: 'top' }).addTo(map);

    L.circle([43.0771, -3.5494], {
      radius: 1300,
      color: '#2c5e43',
      fillColor: '#2c5e43',
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: '4 4'
    }).bindTooltip('Espinosa de los Monteros', { direction: 'top' }).addTo(map);

    renderOfficialParkings();
    renderPermitPoints();
    renderPrivateSpots();
    renderCarMarker();

    map.on('click', (e) => {
      pendingCoords = { lat: Number(e.latlng.lat.toFixed(5)), lon: Number(e.latlng.lng.toFixed(5)) };
      if (typeof onSelectCoords === 'function') {
        onSelectCoords(pendingCoords);
      }
    });

    initialized = true;
    setTimeout(() => map.invalidateSize(), 180);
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
          <a href="${gmaps}" target="_blank" rel="noopener" class="popup-btn">Abrir ruta en Google Maps →</a>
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
    const icon = makePinIcon('#8f3d1f', '🍄');
    loadSpots().forEach(sp => {
      const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${sp.lat},${sp.lon}`;
      const html = `
        <div class="map-popup">
          <div class="popup-tag">SETAL PRIVADO · ${sp.date}</div>
          <h4>${escapeHtml(sp.species)}</h4>
          <p><strong>Hábitat:</strong> ${escapeHtml(sp.habitat)} · <strong>Peso:</strong> ${sp.weightKg} kg</p>
          ${sp.notes ? `<p>${escapeHtml(sp.notes)}</p>` : ''}
          <p class="popup-utm">${sp.lat.toFixed(5)}, ${sp.lon.toFixed(5)}</p>
          <a href="${gmaps}" target="_blank" rel="noopener" class="popup-btn">Navegar al setal →</a>
        </div>`;
      L.marker([sp.lat, sp.lon], { icon }).bindPopup(html).addTo(spotLayer);
    });
  }

  function renderCarMarker() {
    if (!map) return;
    if (carMarker) {
      map.removeLayer(carMarker);
      carMarker = null;
    }
    const car = loadCar();
    if (!car) return;
    const icon = makePinIcon('#264653', '🚗');
    const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${car.lat},${car.lon}`;
    carMarker = L.marker([car.lat, car.lon], { icon })
      .bindPopup(`<div class="map-popup"><div class="popup-tag">TU COCHE APARCADO</div><h4>Ubicación guardada</h4><p>${car.savedLabel}</p><p class="popup-utm">${car.lat.toFixed(5)}, ${car.lon.toFixed(5)}</p><a href="${gmaps}" target="_blank" rel="noopener" class="popup-btn">Volver al coche →</a></div>`)
      .addTo(map);
  }

  function addSpot({ species, habitat, weightKg, notes, lat, lon }) {
    const spots = loadSpots();
    const entry = {
      id: 'spot_' + Date.now(),
      species: species.trim() || 'Setal sin especificar',
      habitat: habitat || 'Hayedo',
      weightKg: Number(weightKg) || 0,
      notes: (notes || '').trim(),
      lat: Number(lat),
      lon: Number(lon),
      date: new Date().toISOString().slice(0, 10)
    };
    spots.unshift(entry);
    saveSpots(spots);
    renderPrivateSpots();
    if (map) map.setView([entry.lat, entry.lon], 14);
    return entry;
  }

  function deleteSpot(id) {
    const spots = loadSpots().filter(s => s.id !== id);
    saveSpots(spots);
    renderPrivateSpots();
    return spots;
  }

  function focusCoords(lat, lon, zoom = 14) {
    if (map) {
      map.setView([lat, lon], zoom, { animate: true });
    }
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
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      coto: 'BU-50008',
      spots: loadSpots()
    }, null, 2);
  }

  function importJSON(text) {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : parsed.spots;
    if (!Array.isArray(arr)) throw new Error('Archivo JSON no válido');
    const valid = arr.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number');
    const merged = [...valid, ...loadSpots()];
    // Deduplicar por id
    const seen = new Set();
    const dedup = merged.filter(s => {
      const k = s.id || `${s.lat}_${s.lon}_${s.date}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    saveSpots(dedup);
    renderPrivateSpots();
    return dedup.length;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function xmlEscape(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));
  }

  return {
    init,
    loadSpots,
    addSpot,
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
