/**
 * MicoMerindades IA — Integración Google Maps, Puente MCP (JSON-RPC 2.0),
 * Enrutador de Rutas Ida y Vuelta e Importador de Marcadores de Google Maps (El Cabrío / Perretxicos).
 */

window.MicoMapsMCP = (() => {
  const MCP_CONFIG_KEY = 'mico_maps_mcp_config_v1';
  const ORIGIN_KEY = 'mico_route_origin_v1';

  function getMcpConfig() {
    try {
      return JSON.parse(localStorage.getItem(MCP_CONFIG_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveMcpConfig(cfg) {
    const clean = {
      mcpUrl: (cfg.mcpUrl || '').trim(),
      mcpToken: (cfg.mcpToken || '').trim(),
      googleMapsKey: (cfg.googleMapsKey || '').trim()
    };
    localStorage.setItem(MCP_CONFIG_KEY, JSON.stringify(clean));
    return clean;
  }

  function getSavedOrigin() {
    try {
      return JSON.parse(localStorage.getItem(ORIGIN_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function saveOrigin(origin) {
    if (origin) localStorage.setItem(ORIGIN_KEY, JSON.stringify(origin));
    else localStorage.removeItem(ORIGIN_KEY);
  }

  /**
   * Invoca una herramienta del servidor MCP de Google Maps vía Streamable HTTP / JSON-RPC 2.0.
   * Compatible con @modelcontextprotocol/server-google-maps expuesto por puente HTTP/SSE.
   */
  async function callMcpTool(toolName, args = {}) {
    const cfg = getMcpConfig();
    if (!cfg.mcpUrl) throw new Error('MCP_NOT_CONFIGURED');

    const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
    if (cfg.mcpToken) headers['Authorization'] = `Bearer ${cfg.mcpToken}`;

    const payload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: { name: toolName, arguments: args }
    };

    const res = await fetch(cfg.mcpUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error(`MCP HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || 'Error en herramienta MCP');

    // Extraer texto/JSON del formato estándar MCP content[]
    const content = data.result?.content;
    if (Array.isArray(content) && content.length) {
      const txt = content.map(c => c.text || '').join('\n').trim();
      try { return JSON.parse(txt); } catch { return { rawText: txt }; }
    }
    return data.result;
  }

  async function testMcpConnection() {
    const cfg = getMcpConfig();
    if (!cfg.mcpUrl) throw new Error('Introduce la URL de tu servidor o puente HTTP MCP de Google Maps.');

    const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
    if (cfg.mcpToken) headers['Authorization'] = `Bearer ${cfg.mcpToken}`;

    const res = await fetch(cfg.mcpUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
    });
    if (!res.ok) throw new Error(`No respondió el endpoint MCP (HTTP ${res.status})`);
    const data = await res.json();
    const tools = data.result?.tools || [];
    return { ok: true, toolsCount: tools.length, toolNames: tools.map(t => t.name) };
  }

  /**
   * Geocodifica una dirección libre (usa MCP maps_geocode -> Google Maps API -> Nominatim OSM).
   */
  async function geocodeAddress(query) {
    const q = (query || '').trim();
    if (!q) throw new Error('Escribe una dirección o localidad de salida.');

    // Atajo si el usuario pegó coordenadas directamente: "43.0911, -3.4355"
    const directCoords = parseCoordsFromText(q);
    if (directCoords) {
      return {
        lat: directCoords.lat,
        lon: directCoords.lon,
        label: `Coordenadas (${directCoords.lat.toFixed(4)}, ${directCoords.lon.toFixed(4)})`,
        provider: 'Coordenadas directas'
      };
    }

    // 1. Intentar vía MCP Google Maps si está configurado
    const cfg = getMcpConfig();
    if (cfg.mcpUrl) {
      try {
        const mcpRes = await callMcpTool('maps_geocode', { address: `${q}, España` });
        const loc = mcpRes?.location || mcpRes?.results?.[0]?.geometry?.location;
        if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
          return {
            lat: Number(loc.lat.toFixed(5)),
            lon: Number(loc.lng.toFixed(5)),
            label: mcpRes.formatted_address || mcpRes?.results?.[0]?.formatted_address || q,
            provider: 'Google Maps MCP'
          };
        }
      } catch {
        // Fallback transparente a Nominatim
      }
    }

    // 2. Geocodificación abierta en tiempo real con Nominatim (priorizando España / Norte de Burgos)
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=es&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
    if (!res.ok) throw new Error('Error al buscar la dirección.');
    const arr = await res.json();
    if (!arr.length) throw new Error(`No se encontró "${q}". Prueba con localidad + provincia (ej. Bercedo, Burgos).`);

    return {
      lat: Number(parseFloat(arr[0].lat).toFixed(5)),
      lon: Number(parseFloat(arr[0].lon).toFixed(5)),
      label: arr[0].display_name.split(',').slice(0, 3).join(', '),
      provider: 'OpenStreetMap Nominatim'
    };
  }

  /**
   * Calcula el tramo de acceso en coche (IDA Y VUELTA) desde el punto de partida elegido
   * hasta el inicio de la ruta micológica, usando MCP maps_directions o OSRM real.
   */
  async function computeApproachRoundTrip(origin, trailhead) {
    const fallbackDistKm = haversineKm(origin.lat, origin.lon, trailhead.lat, trailhead.lon) * 1.28;
    const fallbackResult = {
      oneWayKm: Number(fallbackDistKm.toFixed(1)),
      roundTripKm: Number((fallbackDistKm * 2).toFixed(1)),
      oneWayMin: Math.max(2, Math.round((fallbackDistKm / 52) * 60)),
      roundTripMin: Math.max(4, Math.round(((fallbackDistKm * 2) / 52) * 60)),
      geometry: [[origin.lat, origin.lon], [trailhead.lat, trailhead.lon]],
      provider: 'Estimación directa (offline)'
    };

    // 1. Intentar Google Maps MCP si está activo
    const cfg = getMcpConfig();
    if (cfg.mcpUrl) {
      try {
        const mcpDir = await callMcpTool('maps_directions', {
          origin: `${origin.lat},${origin.lon}`,
          destination: `${trailhead.lat},${trailhead.lon}`,
          mode: 'driving'
        });
        const leg = mcpDir?.routes?.[0]?.legs?.[0];
        if (leg?.distance?.value && leg?.duration?.value) {
          const oneWayKm = Number((leg.distance.value / 1000).toFixed(1));
          const oneWayMin = Math.max(1, Math.round(leg.duration.value / 60));
          return {
            oneWayKm,
            roundTripKm: Number((oneWayKm * 2).toFixed(1)),
            oneWayMin,
            roundTripMin: oneWayMin * 2,
            geometry: [[origin.lat, origin.lon], [trailhead.lat, trailhead.lon]],
            provider: 'Google Maps MCP'
          };
        }
      } catch {
        // Seguir a OSRM
      }
    }

    // 2. OSRM real por carretera (gratuito, sin clave)
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${trailhead.lon},${trailhead.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      if (!res.ok) return fallbackResult;
      const data = await res.json();
      const route = data?.routes?.[0];
      if (!route) return fallbackResult;

      const oneWayKm = Number((route.distance / 1000).toFixed(1));
      const oneWayMin = Math.max(1, Math.round(route.duration / 60));
      const geom = (route.geometry?.coordinates || []).map(([lon, lat]) => [lat, lon]);
      return {
        oneWayKm,
        roundTripKm: Number((oneWayKm * 2).toFixed(1)),
        oneWayMin,
        roundTripMin: oneWayMin * 2,
        geometry: geom.length ? geom : fallbackResult.geometry,
        provider: 'OSRM Carretera Real'
      };
    } catch {
      return fallbackResult;
    }
  }

  /**
   * Construye el enlace oficial de Google Maps IDA Y VUELTA:
   * Origen -> Inicio/Puntos intermedios -> Regreso exacto al Origen.
   */
  function buildGoogleMapsRoundTripUrl(origin, routeOrSpots, mode = 'driving') {
    const start = origin ? `${origin.lat},${origin.lon}` : `${routeOrSpots.trailhead.lat},${routeOrSpots.trailhead.lon}`;
    let waypoints = [];

    if (routeOrSpots.waypoints && routeOrSpots.waypoints.length) {
      if (mode === 'walking') {
        // Tramo a pie ida y vuelta: sale del trailhead, recorre los hitos clave y vuelve al trailhead
        const th = `${routeOrSpots.trailhead.lat},${routeOrSpots.trailhead.lon}`;
        const mids = routeOrSpots.waypoints.slice(1, -1).map(w => `${w.lat},${w.lon}`);
        return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(th)}&destination=${encodeURIComponent(th)}&waypoints=${encodeURIComponent(mids.join('|'))}&travelmode=walking`;
      }
      // En coche ida y vuelta: desde dirección/ubicación elegida -> aparcamiento oficial -> regreso al punto de partida
      waypoints = [`${routeOrSpots.trailhead.lat},${routeOrSpots.trailhead.lon}`];
    } else if (Array.isArray(routeOrSpots)) {
      waypoints = routeOrSpots.slice(0, 8).map(s => `${s.lat},${s.lon}`);
    }

    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(start)}&destination=${encodeURIComponent(start)}&waypoints=${encodeURIComponent(waypoints.join('|'))}&travelmode=${mode}`;
  }

  /**
   * Genera un archivo GPX 1.1 completo de ruta Ida y Vuelta para Wikiloc / Garmin / OruxMaps.
   */
  function buildRoundTripGPX(route, origin) {
    const trkpts = (route.waypoints || []).map(w =>
      `      <trkpt lat="${w.lat}" lon="${w.lon}"><name>${xmlEsc(w.name)}</name></trkpt>`
    ).join('\n');

    const wpts = (route.waypoints || []).map(w =>
      `  <wpt lat="${w.lat}" lon="${w.lon}"><name>${xmlEsc(w.name)}</name><sym>Flag, Green</sym></wpt>`
    ).join('\n');

    const originWpt = origin
      ? `  <wpt lat="${origin.lat}" lon="${origin.lon}"><name>${xmlEsc('Punto de partida: ' + origin.label)}</name><sym>Car</sym></wpt>\n`
      : '';

    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="MicoMerindades IA - Ruta Ida y Vuelta BU-50008" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${xmlEsc(route.name)} (Ida y Vuelta)</name>
    <desc>${xmlEsc(route.description || '')}</desc>
  </metadata>
${originWpt}${wpts}
  <trk>
    <name>${xmlEsc(route.name)} - Ida y Vuelta</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
  }

  /**
   * Importa marcadores de Google Maps en múltiples formatos:
   * - Google Takeout GeoJSON (Saved Places.json)
   * - Google My Maps KML (.kml)
   * - Google Takeout CSV (.csv)
   * - GPX (.gpx)
   * - Enlaces de Google Maps o coordenadas pegadas en texto libre (uno por línea)
   */
  function parseGoogleMapsImport(rawText, fileName = '', defaultSpecies = 'Perretxico / Seta de San Jorge', defaultZoneNote = 'Zona El Cabrío (Google Maps)') {
    const text = (rawText || '').trim();
    if (!text) throw new Error('No hay contenido para importar.');
    const lowerName = fileName.toLowerCase();
    const extracted = [];

    // 1. GeoJSON / Google Takeout Saved Places JSON
    if (lowerName.endsWith('.json') || lowerName.endsWith('.geojson') || text.startsWith('{') || text.startsWith('[')) {
      try {
        const obj = JSON.parse(text);
        if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
          obj.features.forEach((f, idx) => {
            const coords = f.geometry?.coordinates;
            if (Array.isArray(coords) && coords.length >= 2) {
              const lon = Number(coords[0]);
              const lat = Number(coords[1]);
              if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
                const props = f.properties || {};
                const title = props.Title || props.name || props.Location?.['Business Name'] || `Marcador Google Maps #${idx + 1}`;
                const comment = props.Comment || props.description || defaultZoneNote;
                extracted.push({ name: title, lat, lon, notes: comment });
              }
            }
          });
        } else if (Array.isArray(obj.spots || obj)) {
          const list = obj.spots || obj;
          list.forEach((item, idx) => {
            if (typeof item.lat === 'number' && typeof item.lon === 'number') {
              extracted.push({
                name: item.name || item.species || `Setal #${idx + 1}`,
                lat: item.lat,
                lon: item.lon,
                notes: item.notes || defaultZoneNote
              });
            }
          });
        }
      } catch {
        // Si no es JSON válido, intentar otros parsers abajo
      }
    }

    // 2. KML (Google My Maps) o GPX
    if (!extracted.length && (lowerName.endsWith('.kml') || lowerName.endsWith('.gpx') || text.includes('<kml') || text.includes('<gpx'))) {
      const parser = new DOMParser();
      const xml = parser.parseFromString(text, 'application/xml');

      // KML Placemarks
      xml.querySelectorAll('Placemark').forEach((pm, idx) => {
        const coordText = pm.querySelector('Point coordinates, coordinates')?.textContent?.trim();
        if (!coordText) return;
        const firstTriple = coordText.split(/\s+/)[0].split(',');
        const lon = parseFloat(firstTriple[0]);
        const lat = parseFloat(firstTriple[1]);
        if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
          const name = pm.querySelector('name')?.textContent?.trim() || `Marcador KML #${idx + 1}`;
          const desc = pm.querySelector('description')?.textContent?.trim() || defaultZoneNote;
          extracted.push({ name, lat, lon, notes: desc });
        }
      });

      // GPX waypoints
      xml.querySelectorAll('wpt').forEach((wpt, idx) => {
        const lat = parseFloat(wpt.getAttribute('lat'));
        const lon = parseFloat(wpt.getAttribute('lon'));
        if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
          const name = wpt.querySelector('name')?.textContent?.trim() || `Waypoint GPX #${idx + 1}`;
          const desc = wpt.querySelector('desc')?.textContent?.trim() || defaultZoneNote;
          extracted.push({ name, lat, lon, notes: desc });
        }
      });
    }

    // 3. CSV de Google Takeout o texto línea por línea con URLs de Google Maps / coordenadas
    if (!extracted.length) {
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      lines.forEach((line, idx) => {
        const found = parseCoordsFromText(line);
        if (found) {
          // Intentar rescatar un título si la línea tiene texto antes de la URL o coma
          let cleanTitle = line
            .replace(/https?:\/\/\S+/g, '')
            .replace(/-?\d{1,2}\.\d+\s*[,;\s]\s*-?\d{1,3}\.\d+/g, '')
            .replace(/^["',;\s-]+|["',;\s-]+$/g, '')
            .trim();
          if (!cleanTitle || cleanTitle.length < 2) {
            cleanTitle = `Setal Perretxico El Cabrío #${idx + 1}`;
          }
          extracted.push({
            name: cleanTitle,
            lat: found.lat,
            lon: found.lon,
            notes: defaultZoneNote
          });
        }
      });
    }

    if (!extracted.length) {
      throw new Error('No se detectaron coordenadas válidas. Acepta Google Takeout (.json/.csv), My Maps (.kml), GPX, enlaces de Google Maps con @lat,lon o pares "lat, lon".');
    }

    return extracted.map(item => ({
      species: defaultSpecies,
      habitat: 'Pradera',
      weightKg: 0,
      lat: Number(item.lat.toFixed(5)),
      lon: Number(item.lon.toFixed(5)),
      notes: `${item.name}${item.notes && item.notes !== item.name ? ' · ' + item.notes : ''}`,
      source: 'google-maps'
    }));
  }

  function parseCoordsFromText(str) {
    // Formato URL Google Maps: @43.0911,-3.4355 o !3d43.0911!4d-3.4355 o q=43.0911,-3.4355
    const bangMatch = str.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    if (bangMatch) return { lat: parseFloat(bangMatch[1]), lon: parseFloat(bangMatch[2]) };

    const atMatch = str.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    if (atMatch) return { lat: parseFloat(atMatch[1]), lon: parseFloat(atMatch[2]) };

    const pairMatch = str.match(/(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})/);
    if (pairMatch) {
      const lat = parseFloat(pairMatch[1]);
      const lon = parseFloat(pairMatch[2]);
      if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        return { lat, lon };
      }
    }
    return null;
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function xmlEsc(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));
  }

  return {
    getMcpConfig,
    saveMcpConfig,
    getSavedOrigin,
    saveOrigin,
    callMcpTool,
    testMcpConnection,
    geocodeAddress,
    computeApproachRoundTrip,
    buildGoogleMapsRoundTripUrl,
    buildRoundTripGPX,
    parseGoogleMapsImport,
    haversineKm
  };
})();
