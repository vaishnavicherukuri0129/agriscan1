/**
 * Scan2Farm AI - Live Weather & Forecast Service
 *
 * Uses REAL weather API data only (never shows fake or hardcoded live weather values):
 *   1. Flask backend proxy `GET /api/weather?location=...` when served over HTTP(S)
 *      (keeps optional OPENWEATHER_API_KEY secure in backend env vars)
 *   2. Direct keyless Open-Meteo Geocoding + 7-day Forecast API from the browser
 *
 * If weather data cannot be fetched, returns a clear unavailable status instead
 * of substituting simulated numbers.
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  let activeFetchPromise = null;
  let lastQueriedLocation = null;

  function wmoToCondition(code) {
    const c = Number(code || 0);
    if (c === 0) return { en: 'Clear Sky', te: 'స్పష్టమైన ఆకాశం', icon: 'sun' };
    if (c === 1) return { en: 'Mainly Clear', te: 'ఎక్కువగా స్పష్టంగా', icon: 'sun' };
    if (c === 2) return { en: 'Partly Cloudy', te: 'పాక్షికంగా మేఘావృతం', icon: 'cloud' };
    if (c === 3) return { en: 'Overcast', te: 'దట్టమైన మేఘాలు', icon: 'cloud' };
    if (c === 45 || c === 48) return { en: 'Fog / Mist', te: 'పొగమంచు', icon: 'cloud' };
    if (c >= 51 && c <= 57) return { en: 'Drizzle', te: 'చిరుజల్లులు', icon: 'cloudRain' };
    if (c >= 61 && c <= 65) return { en: 'Rain', te: 'వర్షం', icon: 'cloudRain' };
    if (c === 66 || c === 67) return { en: 'Cold Rain', te: 'చల్లని వర్షం', icon: 'cloudRain' };
    if (c >= 71 && c <= 77) return { en: 'Snow / Sleet', te: 'మంచు', icon: 'cloud' };
    if (c >= 80 && c <= 82) return { en: 'Rain Showers', te: 'వర్షపు జల్లులు', icon: 'cloudRain' };
    if (c >= 95 && c <= 99) return { en: 'Thunderstorm', te: 'ఉరుములతో కూడిన వర్షం', icon: 'cloudRain' };
    return { en: 'Variable Weather', te: 'మారుతున్న వాతావరణం', icon: 'cloud' };
  }

  function isHttpOrigin() {
    return typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');
  }

  function formatDayShort(isoDate, lang) {
    try {
      const dt = new Date(isoDate + 'T12:00:00');
      if (lang === 'te') {
        const teDays = ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'];
        return teDays[dt.getDay()] + ' ' + dt.getDate();
      }
      return dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
    } catch (e) {
      return isoDate;
    }
  }

  function buildAlerts(w) {
    const alerts = [];
    if (!w || !w.available) return alerts;

    const soil = window.Scan2Farm.getSoilById(window.Scan2Farm.state && window.Scan2Farm.state.profile && window.Scan2Farm.state.profile.soilId);
    const soilNameEn = soil ? soil.name : 'your soil';
    const soilNameTe = soil ? soil.nameTe : 'మీ నేల';

    const next3DayRain = (w.forecast || []).slice(0, 3).reduce(function (sum, d) {
      return sum + (Number(d.rainfallMm) || 0);
    }, 0);

    if (w.rainfallMm >= 20 || next3DayRain >= 45) {
      alerts.push({
        severity: 'danger',
        icon: 'cloudRain',
        titleEn: 'Heavy Rainfall Alert',
        titleTe: 'భారీ వర్షపాతం హెచ్చరిక',
        messageEn: 'Significant rain expected (next 3 days: ' + Math.round(next3DayRain) + ' mm). Clear drainage furrows in ' + soilNameEn + ' and delay spraying.',
        messageTe: 'రాబోయే 3 రోజుల్లో సుమారు ' + Math.round(next3DayRain) + ' మి.మీ. వర్షం పడే అవకాశం ఉంది. ' + soilNameTe + ' లో నీరు నిలిచిపోకుండా కాలువలు తీయండి మరియు మందుల పిచికారీ ఆపండి.'
      });
    }
    if (w.temp >= 37) {
      alerts.push({
        severity: 'warning',
        icon: 'thermometer',
        titleEn: 'High Temperature Advisory',
        titleTe: 'అధిక ఉష్ణోగ్రత హెచ్చరిక',
        messageEn: 'Current temperature is ' + w.temp + '°C. Irrigate early morning or evening and apply mulch to reduce soil evaporation.',
        messageTe: 'ప్రస్తుత ఉష్ణోగ్రత ' + w.temp + '°C ఉంది. ఉదయం లేదా సాయంత్రం నీరు పెట్టండి మరియు మల్చింగ్ వాడండి.'
      });
    }
    if (next3DayRain < 3 && w.humidity < 55) {
      alerts.push({
        severity: 'warning',
        icon: 'droplet',
        titleEn: 'Dry Conditions / Irrigation Reminder',
        titleTe: 'పొడి వాతావరణం / నీటి తడి సూచన',
        messageEn: 'Low humidity (' + w.humidity + '%) and minimal rainfall forecast over the next 3 days. Monitor top-soil moisture closely.',
        messageTe: 'తేమ తక్కువగా (' + w.humidity + '%) ఉండి, రాబోయే 3 రోజుల్లో వర్షం అవకాశం తక్కువ. నేలలో తేమను చూసుకుని అవసరమైతే తడి అందించండి.'
      });
    }
    if (alerts.length === 0) {
      alerts.push({
        severity: 'good',
        icon: 'checkCircle',
        titleEn: 'Normal Field Conditions',
        titleTe: 'సాధారణ పొలం పరిస్థితులు',
        messageEn: 'Current live conditions (' + w.temp + '°C, ' + w.humidity + '% humidity) look stable. Check top 2 inches of ' + soilNameEn + ' before irrigating.',
        messageTe: 'ప్రస్తుత వాతావరణం (' + w.temp + '°C, తేమ ' + w.humidity + '%) సాధారణంగా ఉంది. తడి పెట్టే ముందు ' + soilNameTe + ' తేమను పరిశీలించండి.'
      });
    }
    return alerts;
  }

  async function geocodeDirect(candidates) {
    for (let i = 0; i < candidates.length; i++) {
      const q = candidates[i];
      const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' +
        encodeURIComponent(q.replace(/,\s*India$/i, '').split(',')[0].trim()) +
        '&count=5&language=en&format=json&countryCode=IN';
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const json = await resp.json();
        const results = json && Array.isArray(json.results) ? json.results : [];
        if (results.length > 0) {
          // Prefer match whose admin2/admin1 aligns with query text
          const qLower = q.toLowerCase();
          const best = results.find(function (r) {
            const a1 = String(r.admin1 || '').toLowerCase();
            const a2 = String(r.admin2 || '').toLowerCase();
            return (a1 && qLower.indexOf(a1) !== -1) || (a2 && qLower.indexOf(a2) !== -1);
          }) || results[0];
          return {
            lat: best.latitude,
            lon: best.longitude,
            resolvedName: [best.name, best.admin2, best.admin1].filter(Boolean).join(', ')
          };
        }
      } catch (e) {
        throw e; // Network error — surface clearly
      }
    }
    return null;
  }

  async function fetchDirectOpenMeteo(loc) {
    const candidates = window.Scan2Farm.locationSync
      ? window.Scan2Farm.locationSync.getQueryCandidates(loc)
      : [loc.raw || loc.district];

    const geo = await geocodeDirect(candidates);
    if (!geo) {
      throw new Error('Location "' + (loc.raw || loc.district) + '" could not be found by the weather geocoding service. Please check your saved location in My Profile.');
    }

    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + geo.lat +
      '&longitude=' + geo.lon +
      '&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' +
      '&forecast_days=7&timezone=Asia%2FKolkata';

    const resp = await fetch(url);
    if (!resp.ok) throw new Error('Open-Meteo returned HTTP ' + resp.status);
    const json = await resp.json();
    const cur = json.current || {};
    if (cur.temperature_2m === undefined || cur.temperature_2m === null) {
      throw new Error('Weather API returned incomplete current weather data.');
    }

    const cond = wmoToCondition(cur.weather_code);
    const daily = json.daily || {};
    const times = Array.isArray(daily.time) ? daily.time : [];
    const forecast = times.map(function (dStr, idx) {
      const dc = wmoToCondition((daily.weather_code || [])[idx]);
      return {
        date: dStr,
        tempMax: Math.round(Number((daily.temperature_2m_max || [])[idx] ?? 0)),
        tempMin: Math.round(Number((daily.temperature_2m_min || [])[idx] ?? 0)),
        rainfallMm: Math.round(Number((daily.precipitation_sum || [])[idx] ?? 0) * 10) / 10,
        rainProb: (daily.precipitation_probability_max || [])[idx] != null ? Math.round(Number(daily.precipitation_probability_max[idx])) : null,
        conditionEn: dc.en,
        conditionTe: dc.te,
        icon: dc.icon
      };
    });

    const weeklyRainMm = Math.round(forecast.reduce(function (s, d) { return s + (d.rainfallMm || 0); }, 0) * 10) / 10;

    return {
      available: true,
      source: 'open-meteo',
      sourceLabelEn: 'Live Weather — Open-Meteo',
      sourceLabelTe: 'లైవ్ వాతావరణం — Open-Meteo',
      queriedLocation: loc.raw,
      resolvedName: geo.resolvedName,
      temp: Math.round(Number(cur.temperature_2m)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 0)),
      rainfallMm: Math.round(Number(cur.precipitation ?? 0) * 10) / 10,
      weeklyRainMm: weeklyRainMm,
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 0)),
      conditionEn: cond.en,
      conditionTe: cond.te,
      icon: cond.icon,
      forecast: forecast,
      fetchedAt: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };
  }

  window.Scan2Farm.weatherService = {
    formatDayShort: formatDayShort,
    wmoToCondition: wmoToCondition,

    getCurrent: function () {
      const s = window.Scan2Farm.state;
      const loc = window.Scan2Farm.locationSync ? window.Scan2Farm.locationSync.getSavedLocation() : { raw: '' };
      if (!s || !s.liveWeather || !s.liveWeather.available) return null;
      if (loc.raw && s.liveWeather.queriedLocation && s.liveWeather.queriedLocation.toLowerCase() !== loc.raw.toLowerCase()) {
        return null; // Farmer changed saved location — require fresh fetch
      }
      const w = Object.assign({}, s.liveWeather);
      w.alerts = buildAlerts(w);
      return w;
    },

    getStatus: function () {
      const s = window.Scan2Farm.state;
      return {
        loading: !!(s && s.weatherLoading),
        error: (s && s.weatherError) || '',
        data: this.getCurrent()
      };
    },

    fetchLive: async function (force) {
      const loc = window.Scan2Farm.locationSync ? window.Scan2Farm.locationSync.getSavedLocation() : { raw: '' };
      const s = window.Scan2Farm.state;

      if (!loc.raw) {
        const msg = 'No saved location found in your farmer profile. Please update your location in My Profile.';
        s.liveWeather = null;
        s.weatherError = msg;
        s.weatherLoading = false;
        throw new Error(msg);
      }

      if (!force && activeFetchPromise && lastQueriedLocation === loc.raw) {
        return activeFetchPromise;
      }

      lastQueriedLocation = loc.raw;
      s.weatherLoading = true;
      s.weatherError = '';

      activeFetchPromise = (async function () {
        try {
          let result = null;

          // 1. Try Flask backend proxy first when served over http(s)
          if (isHttpOrigin()) {
            try {
              const resp = await fetch('/api/weather?location=' + encodeURIComponent(loc.raw));
              if (resp.ok) {
                const json = await resp.json();
                if (json && json.available) {
                  result = json;
                  result.queriedLocation = loc.raw;
                }
              }
            } catch (backendErr) {
              // Backend weather route unavailable; try direct Open-Meteo API below
            }
          }

          // 2. Direct keyless Open-Meteo Geocoding + Forecast API
          if (!result) {
            result = await fetchDirectOpenMeteo(loc);
          }

          result.alerts = buildAlerts(result);
          s.liveWeather = result;
          s.weatherError = '';
          s.weatherLoading = false;
          // Sync live temperature/humidity to state metadata without clobbering manual lab inputs
          if (s.profile) {
            s.profile.liveTemp = result.temp;
            s.profile.liveHumidity = result.humidity;
            s.profile.liveRainfall = result.weeklyRainMm;
          }
          if (typeof window.Scan2Farm.saveState === 'function') window.Scan2Farm.saveState();
          return result;
        } catch (err) {
          s.liveWeather = null;
          s.weatherError = err && err.message ? err.message : 'Live weather service is currently unavailable.';
          s.weatherLoading = false;
          throw err;
        } finally {
          activeFetchPromise = null;
        }
      })();

      return activeFetchPromise;
    },

    buildAlerts: buildAlerts,

    /**
     * Backward-compatible read helper for legacy views (dashboardView / teluguView).
     * Never returns fake or hardcoded live weather numbers.
     */
    getData: function () {
      const live = this.getCurrent();
      if (live && live.available) {
        return {
          district: live.resolvedName || live.queriedLocation || '',
          region: live.sourceLabelEn || '',
          temp: live.temp,
          rainfallMm: live.rainfallMm,
          humidity: live.humidity,
          windKmh: live.windKmh,
          condition: live.conditionEn,
          conditionTe: live.conditionTe,
          icon: live.icon,
          source: 'live',
          sourceLabel: live.sourceLabelEn,
          alerts: (live.alerts || []).map(function (a) {
            return {
              severity: a.severity,
              icon: a.icon,
              title: a.titleEn,
              titleTe: a.titleTe,
              message: a.messageEn,
              messageTe: a.messageTe
            };
          })
        };
      }
      return {
        district: '',
        region: '',
        temp: '—',
        rainfallMm: '—',
        humidity: '—',
        windKmh: '—',
        condition: 'Live weather unavailable',
        conditionTe: 'లైవ్ వాతావరణం అందుబాటులో లేదు',
        icon: 'cloud',
        source: 'unavailable',
        sourceLabel: 'Weather unavailable',
        alerts: [{
          severity: 'info',
          icon: 'info',
          title: 'Live Weather Unavailable',
          titleTe: 'లైవ్ వాతావరణం అందుబాటులో లేదు',
          message: 'Open Weather & Season to fetch live weather for your registered location.',
          messageTe: 'మీ నమోదైన ప్రాంతపు లైవ్ వాతావరణం కోసం వాతావరణం & కాలం పేజీని తెరవండి.'
        }]
      };
    }
  };
})();
