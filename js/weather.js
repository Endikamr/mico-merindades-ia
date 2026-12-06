/**
 * MicoMerindades IA — Motor Pluviométrico y de Fructificación Micológica
 * Datos en vivo vía Open-Meteo (sin API key) con caché offline en localStorage.
 */

window.MicoWeather = (() => {
  const CACHE_PREFIX = 'mico_weather_v1_';
  let currentStation = localStorage.getItem('mico_station') || 'espinosa';
  let latestData = null;

  const WMO_LABELS = {
    0: { text: 'Despejado', icon: '☀️' },
    1: { text: 'Mayormente despejado', icon: '🌤️' },
    2: { text: 'Parcialmente nuboso', icon: '⛅' },
    3: { text: 'Nublado', icon: '☁️' },
    45: { text: 'Niebla en el monte', icon: '🌫️' },
    48: { text: 'Niebla con escarcha', icon: '🌫️' },
    51: { text: 'Llovizna débil (orbayu)', icon: '🌦️' },
    53: { text: 'Llovizna moderada', icon: '🌦️' },
    55: { text: 'Llovizna densa', icon: '🌧️' },
    61: { text: 'Lluvia débil', icon: '🌧️' },
    63: { text: 'Lluvia moderada', icon: '🌧️' },
    65: { text: 'Lluvia intensa', icon: '⛈️' },
    71: { text: 'Nieve débil', icon: '🌨️' },
    73: { text: 'Nieve moderada', icon: '❄️' },
    75: { text: 'Nieve intensa', icon: '❄️' },
    80: { text: 'Chubascos débiles', icon: '🌦️' },
    81: { text: 'Chubascos moderados', icon: '🌧️' },
    82: { text: 'Chubascos fuertes', icon: '⛈️' },
    95: { text: 'Tormenta', icon: '⛈️' }
  };

  function getWmo(code) {
    return WMO_LABELS[code] || { text: 'Variable', icon: '🌥️' };
  }

  function buildUrl(lat, lon) {
    return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&past_days=14&forecast_days=5&timezone=Europe%2FMadrid`;
  }

  async function fetchStation(stationKey) {
    currentStation = stationKey;
    localStorage.setItem('mico_station', stationKey);
    const station = window.MICO_DATA.weatherStations[stationKey] || window.MICO_DATA.weatherStations.espinosa;
    const cacheKey = CACHE_PREFIX + station.id;

    try {
      const res = await fetch(buildUrl(station.lat, station.lon), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const raw = await res.json();
      const parsed = processWeather(raw, station, false);
      localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), parsed }));
      latestData = parsed;
      return parsed;
    } catch (err) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const obj = JSON.parse(cached);
        obj.parsed.offline = true;
        obj.parsed.savedAt = obj.savedAt;
        latestData = obj.parsed;
        return obj.parsed;
      }
      // Fallback estacional realista para Las Merindades si nunca hubo conexión
      const fallback = buildOfflineFallback(station);
      latestData = fallback;
      return fallback;
    }
  }

  function processWeather(raw, station, offline) {
    const daily = raw.daily || {};
    const times = daily.time || [];
    const precip = daily.precipitation_sum || [];
    const tMax = daily.temperature_2m_max || [];
    const tMin = daily.temperature_2m_min || [];
    const codes = daily.weather_code || [];

    // Los primeros 14 días son histórico reciente (índice 0..13), el índice 14 es hoy y 15..18 previsión
    const pastCount = Math.min(14, Math.max(0, times.length - 5));
    const past14Days = [];
    let rain14d = 0;
    let rain7d = 0;
    let frostNights = 0;
    let sumAvgTemp = 0;

    for (let i = 0; i < pastCount; i++) {
      const p = Number(precip[i] || 0);
      const min = Number(tMin[i] ?? 6);
      const max = Number(tMax[i] ?? 15);
      rain14d += p;
      if (i >= pastCount - 7) rain7d += p;
      if (min <= 1.0) frostNights++;
      sumAvgTemp += (min + max) / 2;
      past14Days.push({
        date: times[i],
        rain: Number(p.toFixed(1)),
        tMin: Math.round(min),
        tMax: Math.round(max)
      });
    }

    const avgTemp14d = pastCount > 0 ? sumAvgTemp / pastCount : 12;
    const forecast = [];
    for (let i = pastCount; i < times.length; i++) {
      forecast.push({
        date: times[i],
        rain: Number((precip[i] || 0).toFixed(1)),
        tMin: Math.round(tMin[i] ?? 5),
        tMax: Math.round(tMax[i] ?? 14),
        wmo: getWmo(codes[i])
      });
    }

    const current = {
      temp: Math.round(raw.current?.temperature_2m ?? avgTemp14d),
      humidity: Math.round(raw.current?.relative_humidity_2m ?? 76),
      wind: Math.round(raw.current?.wind_speed_10m ?? 11),
      precipNow: Number((raw.current?.precipitation ?? 0).toFixed(1)),
      wmo: getWmo(raw.current?.weather_code ?? 2)
    };

    const indices = computeFruitingIndices({
      rain14d,
      rain7d,
      avgTemp14d,
      humidity: current.humidity,
      frostNights,
      month: new Date().getMonth() + 1
    });

    return {
      station,
      offline,
      savedAt: Date.now(),
      current,
      rain14d: Number(rain14d.toFixed(1)),
      rain7d: Number(rain7d.toFixed(1)),
      avgTemp14d: Number(avgTemp14d.toFixed(1)),
      frostNights,
      past14Days,
      forecast,
      indices
    };
  }

  function computeFruitingIndices({ rain14d, rain7d, avgTemp14d, humidity, frostNights, month }) {
    // 1. Puntuación hídrica (0-45 pts): lo óptimo en suelos de Merindades es 35-95 mm en 14 días
    let rainScore = 0;
    if (rain14d < 5) rainScore = 6;
    else if (rain14d < 20) rainScore = 10 + (rain14d / 20) * 18;
    else if (rain14d <= 95) rainScore = 28 + Math.min(17, ((rain14d - 20) / 55) * 17);
    else if (rain14d <= 150) rainScore = 40 - ((rain14d - 95) / 55) * 10;
    else rainScore = 26;

    // 2. Puntuación térmica (0-35 pts): óptimo 10-17 °C de media sin heladas repetidas
    let tempScore = 0;
    if (avgTemp14d < 3) tempScore = 4;
    else if (avgTemp14d < 8) tempScore = 8 + ((avgTemp14d - 3) / 5) * 14;
    else if (avgTemp14d <= 18) tempScore = 24 + (1 - Math.abs(avgTemp14d - 13) / 5) * 11;
    else if (avgTemp14d <= 24) tempScore = Math.max(8, 28 - (avgTemp14d - 18) * 3.5);
    else tempScore = 6;

    tempScore = Math.max(2, tempScore - frostNights * 3.5);

    // 3. Humedad y estacionalidad (0-20 pts)
    const humScore = Math.min(12, Math.max(2, ((humidity - 35) / 55) * 12));
    const peakMonths = [4, 5, 9, 10, 11];
    const goodMonths = [6, 8, 12];
    const seasonBonus = peakMonths.includes(month) ? 8 : goodMonths.includes(month) ? 5 : 2;

    const overall = Math.round(Math.max(5, Math.min(98, rainScore + tempScore + humScore + seasonBonus)));

    // Desglose por hábitat de Coto BU-50008
    const isSpring = [3, 4, 5, 6].includes(month);
    const isLateAutumn = [10, 11, 12].includes(month);

    const hayedo = Math.round(Math.max(5, Math.min(98, overall + (humidity > 72 ? 6 : -4) + (isSpring ? -14 : 5))));
    const robledal = Math.round(Math.max(5, Math.min(98, overall + (avgTemp14d > 13 ? 5 : -3) + (month === 9 || month === 10 ? 6 : 0))));
    const pinar = Math.round(Math.max(5, Math.min(98, overall + (isLateAutumn ? 9 : 0) + (frostNights > 0 && frostNights <= 3 ? 4 : 0))));
    const pradera = Math.round(Math.max(5, Math.min(98, overall + (isSpring ? 16 : -6) + (rain7d >= 12 ? 5 : -4))));

    let verdict = 'Actividad baja';
    let advice = 'Suelo seco o demasiado frío. Espera un episodio de lluvia seguido de 10-14 días templados.';
    let level = 'low';

    if (overall >= 72) {
      verdict = 'Brote muy favorable';
      advice = 'Humedad acumulada y temperaturas ideales en BU-50008. Prioriza hayedos umbríos (Alto el Caballo, La Cubilla) y pinares de Dosante.';
      level = 'high';
    } else if (overall >= 48) {
      verdict = 'Condiciones moderadas';
      advice = 'Actividad irregular según orientación y altitud. Busca vaguadas húmedas, caras norte y zonas con musgo profundo.';
      level = 'mid';
    }

    if (frostNights >= 3) {
      advice = `Se registraron ${frostNights} noches con helada reciente: el boletus se frena, pero en pinares (níscalo) y hayedos bajos (lengua de vaca) aún aguanta.`;
    }

    return { overall, verdict, advice, level, habitats: { Hayedo: hayedo, Robledal: robledal, Pinar: pinar, Pradera: pradera } };
  }

  function buildOfflineFallback(station) {
    const today = new Date();
    const past14Days = [];
    const sampleRain = [0, 2.4, 8.2, 14.5, 4.1, 0, 0, 3.2, 6.8, 1.5, 0, 2.0, 5.4, 1.8];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      past14Days.push({
        date: d.toISOString().slice(0, 10),
        rain: sampleRain[13 - i],
        tMin: 5,
        tMax: 14
      });
    }
    const forecast = [];
    for (let i = 0; i < 5; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      forecast.push({
        date: d.toISOString().slice(0, 10),
        rain: i === 2 ? 4.2 : 0.4,
        tMin: 5,
        tMax: 13,
        wmo: getWmo(i === 2 ? 61 : 2)
      });
    }
    const indices = computeFruitingIndices({
      rain14d: 49.9,
      rain7d: 20.7,
      avgTemp14d: 10.5,
      humidity: 78,
      frostNights: 0,
      month: today.getMonth() + 1
    });

    return {
      station,
      offline: true,
      isEstimate: true,
      savedAt: Date.now(),
      current: { temp: 11, humidity: 78, wind: 10, precipNow: 0, wmo: getWmo(2) },
      rain14d: 49.9,
      rain7d: 20.7,
      avgTemp14d: 10.5,
      frostNights: 0,
      past14Days,
      forecast,
      indices
    };
  }

  function getStation() {
    return currentStation;
  }

  function getLatest() {
    return latestData;
  }

  return { fetchStation, getStation, getLatest };
})();
