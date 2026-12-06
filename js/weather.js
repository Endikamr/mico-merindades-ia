/**
 * MicoMerindades IA — Tiempo en Tiempo Real (Open-Meteo Live + Suelo + Horario Legal + Radar)
 * Incluye temperatura y humedad del suelo (0-9 cm), punto de rocío, presión,
 * horario legal diurno (Orto-Ocaso Decreto 31/2017) y previsión hora a hora (12h).
 */

window.MicoWeather = (() => {
  const CACHE_PREFIX = 'mico_weather_v2_';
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
    return [
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`,
      `current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,wind_gusts_10m,surface_pressure,weather_code,is_day`,
      `hourly=temperature_2m,precipitation_probability,precipitation,weather_code,soil_temperature_0cm,soil_temperature_6cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm,dew_point_2m`,
      `daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,sunrise,sunset`,
      `past_days=14&forecast_days=5&timezone=Europe%2FMadrid`
    ].join('&');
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
    const sunrises = daily.sunrise || [];
    const sunsets = daily.sunset || [];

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

    // Orto y Ocaso de hoy (índice pastCount) -> horario legal de recolección Decreto 31/2017
    const todaySunrise = sunrises[pastCount] || null;
    const todaySunset = sunsets[pastCount] || null;
    const legalWindow = computeLegalDaylight(todaySunrise, todaySunset, raw.current?.is_day);

    // Extraer datos actuales del suelo y próximas 12 horas desde hourly
    const hourly = raw.hourly || {};
    const hTimes = hourly.time || [];
    const nowIsoHour = (raw.current?.time || new Date().toISOString()).slice(0, 13);
    let nowIdx = hTimes.findIndex(t => t.startsWith(nowIsoHour));
    if (nowIdx < 0) nowIdx = Math.max(0, hTimes.length - 120);

    const soilTemp0 = hourly.soil_temperature_0cm?.[nowIdx];
    const soilTemp6 = hourly.soil_temperature_6cm?.[nowIdx];
    const soilMoist3 = hourly.soil_moisture_1_to_3cm?.[nowIdx];
    const soilMoist9 = hourly.soil_moisture_3_to_9cm?.[nowIdx];
    const dewPoint = hourly.dew_point_2m?.[nowIdx];

    const soil = {
      temp0: soilTemp0 != null ? Number(soilTemp0.toFixed(1)) : Number((avgTemp14d - 0.8).toFixed(1)),
      temp6: soilTemp6 != null ? Number(soilTemp6.toFixed(1)) : Number((avgTemp14d - 1.2).toFixed(1)),
      moisturePct: soilMoist9 != null
        ? Math.round(soilMoist9 * 100)
        : soilMoist3 != null
          ? Math.round(soilMoist3 * 100)
          : Math.min(45, Math.max(12, Math.round(rain14d * 0.55))),
      dewPoint: dewPoint != null ? Number(dewPoint.toFixed(1)) : null
    };

    const nextHours = [];
    for (let i = nowIdx; i < Math.min(hTimes.length, nowIdx + 12); i++) {
      nextHours.push({
        hour: hTimes[i].slice(11, 16),
        temp: Math.round(hourly.temperature_2m?.[i] ?? 10),
        rain: Number((hourly.precipitation?.[i] ?? 0).toFixed(1)),
        prob: Math.round(hourly.precipitation_probability?.[i] ?? 0),
        wmo: getWmo(hourly.weather_code?.[i] ?? 2)
      });
    }

    const current = {
      temp: Math.round(raw.current?.temperature_2m ?? avgTemp14d),
      feelsLike: Math.round(raw.current?.apparent_temperature ?? raw.current?.temperature_2m ?? avgTemp14d),
      humidity: Math.round(raw.current?.relative_humidity_2m ?? 76),
      wind: Math.round(raw.current?.wind_speed_10m ?? 11),
      gusts: Math.round(raw.current?.wind_gusts_10m ?? 18),
      pressure: Math.round(raw.current?.surface_pressure ?? 1015),
      precipNow: Number((raw.current?.precipitation ?? 0).toFixed(1)),
      wmo: getWmo(raw.current?.weather_code ?? 2)
    };

    const indices = computeFruitingIndices({
      rain14d,
      rain7d,
      avgTemp14d,
      humidity: current.humidity,
      frostNights,
      soil,
      month: new Date().getMonth() + 1
    });

    return {
      station,
      offline,
      savedAt: Date.now(),
      current,
      soil,
      legalWindow,
      nextHours,
      rain14d: Number(rain14d.toFixed(1)),
      rain7d: Number(rain7d.toFixed(1)),
      avgTemp14d: Number(avgTemp14d.toFixed(1)),
      frostNights,
      past14Days,
      forecast,
      indices
    };
  }

  function computeLegalDaylight(sunriseIso, sunsetIso, isDayFlag) {
    const sunrise = sunriseIso ? sunriseIso.slice(11, 16) : '08:15';
    const sunset = sunsetIso ? sunsetIso.slice(11, 16) : '18:00';
    const isLegalNow = isDayFlag === 1 || isDayFlag === true;
    return {
      sunrise,
      sunset,
      isLegalNow,
      label: isLegalNow
        ? `Horario legal activo (${sunrise} – ${sunset})`
        : `Fuera de horario legal · Recolección prohibida de noche (${sunset} – ${sunrise})`
    };
  }

  function computeFruitingIndices({ rain14d, rain7d, avgTemp14d, humidity, frostNights, soil, month }) {
    let rainScore = 0;
    if (rain14d < 5) rainScore = 6;
    else if (rain14d < 20) rainScore = 10 + (rain14d / 20) * 18;
    else if (rain14d <= 95) rainScore = 28 + Math.min(17, ((rain14d - 20) / 55) * 17);
    else if (rain14d <= 150) rainScore = 40 - ((rain14d - 95) / 55) * 10;
    else rainScore = 26;

    // Ajuste fino con humedad real del suelo (6 cm)
    if (soil && soil.moisturePct >= 24 && soil.moisturePct <= 42) {
      rainScore = Math.min(45, rainScore + 4);
    }

    let tempScore = 0;
    const effTemp = soil && soil.temp6 != null ? (avgTemp14d * 0.55 + soil.temp6 * 0.45) : avgTemp14d;
    if (effTemp < 3) tempScore = 4;
    else if (effTemp < 8) tempScore = 8 + ((effTemp - 3) / 5) * 14;
    else if (effTemp <= 18) tempScore = 24 + (1 - Math.abs(effTemp - 13) / 5) * 11;
    else if (effTemp <= 24) tempScore = Math.max(8, 28 - (effTemp - 18) * 3.5);
    else tempScore = 6;

    tempScore = Math.max(2, tempScore - frostNights * 3.5);

    const humScore = Math.min(12, Math.max(2, ((humidity - 35) / 55) * 12));
    const peakMonths = [4, 5, 9, 10, 11];
    const goodMonths = [6, 8, 12];
    const seasonBonus = peakMonths.includes(month) ? 8 : goodMonths.includes(month) ? 5 : 2;

    const overall = Math.round(Math.max(5, Math.min(98, rainScore + tempScore + humScore + seasonBonus)));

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
      advice = 'Humedad del suelo y temperaturas ideales en BU-50008. Prioriza hayedos umbríos (Alto el Caballo, La Cubilla) y praderas de El Cabrío en primavera.';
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

  /**
   * Obtiene el último barrido del radar meteorológico de precipitación en tiempo real (RainViewer).
   */
  async function fetchRainRadarTileUrl() {
    try {
      const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      const frames = data?.radar?.past || [];
      if (!frames.length) return null;
      const latest = frames[frames.length - 1];
      const host = data.host || 'https://tilecache.rainviewer.com';
      return {
        tileUrl: `${host}${latest.path}/512/{z}/{x}/{y}/2/1_1.png`,
        timestamp: latest.time * 1000
      };
    } catch {
      return null;
    }
  }

  function buildOfflineFallback(station) {
    const today = new Date();
    const past14Days = [];
    const sampleRain = [0, 2.4, 8.2, 14.5, 4.1, 0, 0, 3.2, 6.8, 1.5, 0, 2.0, 5.4, 1.8];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      past14Days.push({ date: d.toISOString().slice(0, 10), rain: sampleRain[13 - i], tMin: 5, tMax: 14 });
    }
    const forecast = [];
    for (let i = 0; i < 5; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      forecast.push({ date: d.toISOString().slice(0, 10), rain: i === 2 ? 4.2 : 0.4, tMin: 5, tMax: 13, wmo: getWmo(i === 2 ? 61 : 2) });
    }
    const soil = { temp0: 9.8, temp6: 10.2, moisturePct: 31, dewPoint: 7.4 };
    const indices = computeFruitingIndices({
      rain14d: 49.9,
      rain7d: 20.7,
      avgTemp14d: 10.5,
      humidity: 78,
      frostNights: 0,
      soil,
      month: today.getMonth() + 1
    });

    return {
      station,
      offline: true,
      isEstimate: true,
      savedAt: Date.now(),
      current: { temp: 11, feelsLike: 10, humidity: 78, wind: 10, gusts: 18, pressure: 1016, precipNow: 0, wmo: getWmo(2) },
      soil,
      legalWindow: computeLegalDaylight(null, null, true),
      nextHours: [],
      rain14d: 49.9,
      rain7d: 20.7,
      avgTemp14d: 10.5,
      frostNights: 0,
      past14Days,
      forecast,
      indices
    };
  }

  return {
    fetchStation,
    fetchRainRadarTileUrl,
    getStation: () => currentStation,
    getLatest: () => latestData
  };
})();
