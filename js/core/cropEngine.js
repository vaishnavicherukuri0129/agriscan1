/**
 * Scan2Farm AI - Validated Crop Recommendation Engine
 *
 * Uses the REAL trained model from the user's uploaded `archive.zip`
 * (`backend/crop_dataset/Crop_recommendation.csv`, 2,200 rows, 22 crops):
 *   1. Priority: Flask backend RandomForest (`POST /recommend`) when running
 *   2. Built-in: Browser Gaussian Naive Bayes (`Scan2Farm.CROP_NB_MODEL`)
 *      trained directly from `Crop_recommendation.csv` (1,760 train / 440 test)
 *
 * Strictly requires laboratory-measured N, P, K, pH plus temperature, humidity,
 * and rainfall before running prediction — never fabricates missing lab values.
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const providers = {};
  let activeProviderName = null;
  let backendUrl = (typeof window !== 'undefined' && window.location && window.location.protocol.indexOf('http') === 0)
    ? ''
    : 'http://localhost:5000';
  let backendCropLoaded = false;

  const REQUIRED_MODEL_FIELDS = [
    { key: 'nitrogen', label: 'Nitrogen (N)', apiKey: 'N' },
    { key: 'phosphorus', label: 'Phosphorus (P)', apiKey: 'P' },
    { key: 'potassium', label: 'Potassium (K)', apiKey: 'K' },
    { key: 'temperature', label: 'Temperature (°C)', apiKey: 'temperature' },
    { key: 'humidity', label: 'Humidity (%)', apiKey: 'humidity' },
    { key: 'ph', label: 'Soil pH', apiKey: 'ph' },
    { key: 'rainfall', label: 'Rainfall (mm)', apiKey: 'rainfall' }
  ];

  const LAB_FIELDS = ['ph', 'nitrogen', 'phosphorus', 'potassium'];

  function isHttpOrigin() {
    return typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');
  }

  function resolveUrl(path) {
    return backendUrl ? (backendUrl.replace(/\/$/, '') + path) : path;
  }

  function hasLocalNbModel() {
    const m = window.Scan2Farm.CROP_NB_MODEL;
    return !!(m && Array.isArray(m.classes) && m.classes.length > 0 && m.stats);
  }

  function runGaussianNb(profile) {
    const m = window.Scan2Farm.CROP_NB_MODEL;
    if (!hasLocalNbModel()) return null;

    const features = m.features || ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'];
    const keyMap = {
      N: 'nitrogen',
      P: 'phosphorus',
      K: 'potassium',
      temperature: 'temperature',
      humidity: 'humidity',
      ph: 'ph',
      rainfall: 'rainfall'
    };

    const inputs = {};
    for (let i = 0; i < features.length; i++) {
      const f = features[i];
      const raw = profile[keyMap[f]];
      const val = Number(raw);
      if (raw === '' || raw === null || raw === undefined || isNaN(val)) {
        return null;
      }
      inputs[f] = val;
    }

    const logProbs = [];
    let maxLp = -Infinity;
    for (let c = 0; c < m.classes.length; c++) {
      const cls = m.classes[c];
      const st = m.stats[cls];
      if (!st) continue;
      let lp = 0; // balanced dataset: 80 train rows per crop
      for (let i = 0; i < features.length; i++) {
        const f = features[i];
        const x = inputs[f];
        const mu = Number(st.mean[f]);
        const v = Math.max(1e-6, Number(st.variance[f]));
        lp += -0.5 * Math.log(2 * Math.PI * v) - ((x - mu) * (x - mu)) / (2 * v);
      }
      if (lp > maxLp) maxLp = lp;
      logProbs.push({ crop: cls, lp: lp });
    }

    // Softmax normalization to proper posterior probabilities summing to 1.0
    let sumExp = 0;
    for (let i = 0; i < logProbs.length; i++) {
      logProbs[i].expVal = Math.exp(logProbs[i].lp - maxLp);
      sumExp += logProbs[i].expVal;
    }

    const ranked = logProbs.map(function (item) {
      return {
        crop: item.crop,
        probability: sumExp > 0 ? item.expVal / sumExp : 0
      };
    }).sort(function (a, b) { return b.probability - a.probability; });

    return {
      available: true,
      status: 'recommended',
      modelName: m.modelName,
      datasetFile: m.sourceFile,
      testAccuracy: m.testAccuracy,
      recommendations: ranked.slice(0, 5),
      note: 'Predicted using Gaussian Naive Bayes trained directly on your uploaded Crop_recommendation.csv (2,200 rows, 22 crops).'
    };
  }

  window.Scan2Farm.cropEngine = {
    getRequiredFields: function () {
      return REQUIRED_MODEL_FIELDS.slice();
    },

    getMissingInputs: function (profile) {
      const p = profile || {};
      return REQUIRED_MODEL_FIELDS.filter(function (f) {
        const v = p[f.key];
        return v === '' || v === null || v === undefined;
      }).map(function (f) { return f.label; });
    },

    needsLabTest: function (profile) {
      const p = profile || {};
      return LAB_FIELDS.some(function (k) {
        return p[k] === '' || p[k] === null || p[k] === undefined;
      });
    },

    setBackendUrl: function (url) {
      backendUrl = url ? String(url).replace(/\/$/, '') : '';
    },

    setBackendCropLoaded: function (flag) {
      backendCropLoaded = !!flag;
    },

    registerProvider: function (name, adapter) {
      if (name && adapter && typeof adapter.recommend === 'function') {
        providers[name] = adapter;
      }
    },

    setActiveProvider: function (name) {
      activeProviderName = name && providers[name] ? name : null;
    },

    getActiveProvider: function () {
      return activeProviderName ? providers[activeProviderName] : null;
    },

    isAvailable: function () {
      const p = this.getActiveProvider();
      return !!(backendCropLoaded || hasLocalNbModel() || (p && p.isAvailable !== false));
    },

    checkBackendStatus: async function () {
      if (!isHttpOrigin()) {
        backendCropLoaded = false;
        return { ready: hasLocalNbModel(), source: hasLocalNbModel() ? 'local-nb' : null };
      }
      try {
        const resp = await fetch(resolveUrl('/health'));
        if (!resp.ok) {
          backendCropLoaded = false;
          return { ready: hasLocalNbModel(), source: hasLocalNbModel() ? 'local-nb' : null };
        }
        const data = await resp.json();
        backendCropLoaded = !!(data && data.cropModelLoaded);
        return {
          ready: backendCropLoaded || hasLocalNbModel(),
          source: backendCropLoaded ? 'flask-rf' : (hasLocalNbModel() ? 'local-nb' : null),
          features: (data && data.cropFeatures) || [],
          classesCount: (data && data.cropClassesCount) || (hasLocalNbModel() ? window.Scan2Farm.CROP_NB_MODEL.classes.length : 0)
        };
      } catch (e) {
        backendCropLoaded = false;
        return { ready: hasLocalNbModel(), source: hasLocalNbModel() ? 'local-nb' : null };
      }
    },

    recommendAsync: async function (profile) {
      const missing = this.getMissingInputs(profile);
      const labRequired = this.needsLabTest(profile);

      if (missing.length > 0) {
        return {
          available: this.isAvailable(),
          status: 'missing_inputs',
          recommendations: [],
          missingInputs: missing,
          labTestRequired: labRequired,
          message: labRequired
            ? 'Please enter your soil test values (Nitrogen, Phosphorus, Potassium, Soil pH) along with Temperature, Humidity, and Rainfall to get predictions from your uploaded Crop_recommendation.csv dataset.'
            : 'Please enter Temperature, Humidity, and Rainfall to run crop prediction.'
        };
      }

      if (this.getActiveProvider()) {
        return this.getActiveProvider().recommend(profile);
      }

      // 1. Try Flask RandomForest backend when running over http(s)
      if (isHttpOrigin() && backendCropLoaded) {
        try {
          const resp = await fetch(resolveUrl('/recommend'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              N: profile.nitrogen,
              P: profile.phosphorus,
              K: profile.potassium,
              temperature: profile.temperature,
              humidity: profile.humidity,
              ph: profile.ph,
              rainfall: profile.rainfall
            })
          });
          if (resp.ok) {
            return await resp.json();
          }
        } catch (e) {
          // Fall through to built-in trained Gaussian NB model from Crop_recommendation.csv
        }
      }

      // 2. Run built-in Gaussian Naive Bayes trained from uploaded Crop_recommendation.csv
      const nbResult = runGaussianNb(profile);
      if (nbResult) return nbResult;

      return {
        available: false,
        status: 'dataset_unavailable',
        recommendations: [],
        missingInputs: missing,
        labTestRequired: labRequired,
        message: 'Crop recommendation model is not loaded.'
      };
    },

    recommendAll: function (profile) {
      const missing = this.getMissingInputs(profile);
      const labRequired = this.needsLabTest(profile);
      const provider = this.getActiveProvider();

      if (provider && provider.isAvailable !== false) {
        if (missing.length > 0) {
          return {
            available: true,
            status: 'missing_inputs',
            recommendations: [],
            missingInputs: missing,
            labTestRequired: labRequired,
            message: 'Please enter all required soil and weather values.'
          };
        }
        return provider.recommend(profile);
      }

      if (hasLocalNbModel()) {
        if (missing.length > 0) {
          return {
            available: true,
            status: 'missing_inputs',
            recommendations: [],
            missingInputs: missing,
            labTestRequired: labRequired,
            message: 'Enter N, P, K, Soil pH, Temperature, Humidity, and Rainfall to predict suitable crops from your uploaded Crop_recommendation.csv dataset (22 crops, 2,200 rows).'
          };
        }
        return runGaussianNb(profile);
      }

      return {
        available: false,
        status: 'dataset_unavailable',
        recommendations: [],
        missingInputs: missing,
        labTestRequired: labRequired,
        message: 'No validated crop recommendation model is loaded.'
      };
    },

    evaluateCrop: function (crop, profile) {
      const res = this.recommendAll(profile);
      if (!res.available || res.status === 'missing_inputs') {
        return { available: res.available, status: res.status, crop: crop, message: res.message };
      }
      const found = (res.recommendations || []).find(function (r) {
        const name = r.crop && typeof r.crop === 'object' ? r.crop.id : String(r.crop || '').toLowerCase();
        return name === crop.id;
      });
      return found || { available: true, crop: crop, level: null, score: null, reasons: [] };
    },

    /**
     * Top 3 Suitable Crops Analyzer
     * Combines:
     *   - Actual soil type from the existing Soil Scanner (REQUIRED)
     *   - Farmer's registered location (district/region)
     *   - Live weather (temperature, rainfall forecast, humidity) if available
     *   - Regional agricultural season (Kharif / Rabi / Zaid)
     *   - Water availability (optional)
     *   - Optional trained Crop_recommendation.csv ML model output when lab NPK+pH are provided
     */
    recommendTop3: function (opts) {
      const o = opts || {};
      const soilId = o.soilId || '';
      const soil = window.Scan2Farm.getSoilById ? window.Scan2Farm.getSoilById(soilId) : null;
      const loc = o.location || (window.Scan2Farm.locationSync ? window.Scan2Farm.locationSync.getSavedLocation() : { raw: '', district: '', state: '' });
      const seasonInfo = o.seasonInfo || (window.Scan2Farm.seasonService ? window.Scan2Farm.seasonService.getCurrentSeason(loc) : null);
      const weather = o.weather && o.weather.available ? o.weather : null;
      const water = String(o.waterAvailability || '').toLowerCase();
      const crops = window.Scan2Farm.CROPS || [];

      if (!soil) {
        return {
          ready: false,
          status: 'missing_soil',
          top3: [],
          soil: null,
          location: loc,
          seasonInfo: seasonInfo,
          weatherUsed: !!weather,
          messageEn: 'Scan your soil first using the Soil Scanner so recommendations use your actual detected soil type.',
          messageTe: 'మీ అసలు నేల రకాన్ని గుర్తించడానికి ముందుగా నేల స్కానర్‌లో ఫోటో స్కాన్ చేయండి.'
        };
      }

      const seasonKey = seasonInfo ? seasonInfo.season : 'Kharif';
      const waterMap = {
        low: 1,
        rainfed: 1,
        'low to moderate': 2,
        moderate: 3,
        'moderate to high': 4,
        high: 4,
        irrigated: 5,
        'very high': 5
      };

      const tempVal = weather ? Number(weather.temp) : null;
      const humVal = weather ? Number(weather.humidity) : null;
      const weekRainVal = weather ? Number(weather.weeklyRainMm || 0) : null;

      // Also check if user entered lab NPK+pH and run real trained CSV model as supplementary signal
      const mlProfile = o.profile || null;
      let mlProbs = null;
      let mlModelName = '';
      if (mlProfile && this.getMissingInputs(mlProfile).length === 0) {
        const mlRes = this.recommendAll(mlProfile);
        if (mlRes && mlRes.status === 'recommended' && Array.isArray(mlRes.recommendations)) {
          mlProbs = {};
          mlModelName = mlRes.modelName || 'Crop_recommendation.csv model';
          mlRes.recommendations.forEach(function (r) {
            const k = String(r.crop && r.crop.id ? r.crop.id : r.crop || '').toLowerCase();
            mlProbs[k] = Number(r.probability || 0);
          });
        }
      }

      const evaluated = crops.map(function (crop) {
        // 1. Soil compatibility (35% base weight)
        const soilScore = (crop.soils && typeof crop.soils[soilId] === 'number') ? crop.soils[soilId] : 50;

        // 2. Regional season suitability (25% base weight)
        const seasonScore = (crop.seasons && typeof crop.seasons[seasonKey] === 'number') ? crop.seasons[seasonKey] : 60;

        // 3. Weather suitability (20% weight when live weather available)
        let weatherScore = null;
        let weatherNoteEn = 'Live weather unavailable — not scored.';
        let weatherNoteTe = 'లైవ్ వాతావరణం అందుబాటులో లేదు.';
        if (weather && tempVal !== null && crop.temperature) {
          const t = crop.temperature;
          let tScore = 50;
          if (tempVal >= t.idealMin && tempVal <= t.idealMax) {
            tScore = 96;
            weatherNoteEn = 'Current temperature (' + tempVal + '°C) is inside the ideal range (' + t.idealMin + '–' + t.idealMax + '°C).';
            weatherNoteTe = 'ప్రస్తుత ఉష్ణోగ్రత (' + tempVal + '°C) అనుకూల స్థాయిలో (' + t.idealMin + '–' + t.idealMax + '°C) ఉంది.';
          } else if (tempVal >= t.min && tempVal <= t.max) {
            tScore = 76;
            weatherNoteEn = 'Current temperature (' + tempVal + '°C) is acceptable (' + t.min + '–' + t.max + '°C tolerated).';
            weatherNoteTe = 'ప్రస్తుత ఉష్ణోగ్రత (' + tempVal + '°C) సాధారణ అనుకూల స్థాయిలో ఉంది.';
          } else {
            tScore = 40;
            weatherNoteEn = 'Current temperature (' + tempVal + '°C) is outside ideal range (' + t.idealMin + '–' + t.idealMax + '°C).';
            weatherNoteTe = 'ప్రస్తుత ఉష్ణోగ్రత (' + tempVal + '°C) అనుకూల పరిధికి బయట ఉంది.';
          }

          // Factor short-term humidity / rain forecast lightly
          if (weekRainVal >= 45 && (crop.waterNeed === 'Low' || crop.id === 'sunflower' || crop.id === 'cotton')) {
            tScore = Math.max(30, tScore - 12);
            weatherNoteEn += ' Heavy rain forecast (' + Math.round(weekRainVal) + ' mm/7d) requires drainage.';
            weatherNoteTe += ' రాబోయే 7 రోజుల్లో ఎక్కువ వర్షం (' + Math.round(weekRainVal) + ' మి.మీ.) ఉండటంతో కాలువలు అవసరం.';
          } else if (weekRainVal >= 20 && (crop.id === 'rice' || crop.id === 'sugarcane' || crop.id === 'turmeric')) {
            tScore = Math.min(100, tScore + 4);
            weatherNoteEn += ' Forecast rain (' + Math.round(weekRainVal) + ' mm/7d) supports moisture need.';
            weatherNoteTe += ' రాబోయే వర్షపు నీరు (' + Math.round(weekRainVal) + ' మి.మీ.) ఈ పంటకు సహాయపడుతుంది.';
          }
          if (humVal !== null && humVal >= 85 && crop.id === 'chilli') {
            weatherNoteEn += ' High humidity (' + humVal + '%): monitor for fungal/sucking pests.';
            weatherNoteTe += ' అధిక తేమ (' + humVal + '%): తెగుళ్ల పట్ల జాగ్రత్త వహించండి.';
          }
          weatherScore = Math.round(tScore);
        }

        // 4. Registered location compatibility (10% base weight)
        let locScore = 62;
        let locMatch = false;
        if (loc && loc.district && Array.isArray(crop.bestDistricts)) {
          const dLow = loc.district.toLowerCase();
          if (crop.bestDistricts.some(function (d) { return d.toLowerCase() === dLow; })) {
            locScore = 95;
            locMatch = true;
          }
        }

        // 5. Optional water availability match (10% weight when selected)
        let waterScore = null;
        let waterMatchNoteEn = '';
        let waterMatchNoteTe = '';
        if (water && waterMap[water]) {
          const avail = waterMap[water];
          const need = waterMap[String(crop.waterNeed || '').toLowerCase()] || 3;
          const diff = avail - need;
          if (diff >= 0) {
            waterScore = 94;
            waterMatchNoteEn = 'Matches your selected water availability.';
            waterMatchNoteTe = 'మీరు ఎంచుకున్న నీటి వసతికి సరిపోతుంది.';
          } else if (diff === -1) {
            waterScore = 70;
            waterMatchNoteEn = 'Slightly higher water need than selected availability — consider drip/mulching.';
            waterMatchNoteTe = 'నీటి అవసరం కొద్దిగా ఎక్కువ — డ్రిప్ లేదా మల్చింగ్ ఉపయోగించండి.';
          } else {
            waterScore = 36;
            waterMatchNoteEn = 'Needs more water than currently available.';
            waterMatchNoteTe = 'ప్రస్తుత నీటి వసతికి ఈ పంట నీటి అవసరం ఎక్కువ.';
          }
        }

        // Compute normalized composite score using ONLY actually available signals
        let weighted = soilScore * 0.35 + seasonScore * 0.25 + locScore * 0.10;
        let wSum = 0.70;
        if (weatherScore !== null) {
          weighted += weatherScore * 0.20;
          wSum += 0.20;
        }
        if (waterScore !== null) {
          weighted += waterScore * 0.10;
          wSum += 0.10;
        }
        const totalScore = Math.round(weighted / wSum);

        // Compatibility labels
        const compatLabel = function (sc) {
          if (sc >= 82) return { en: 'High', te: 'అధికం', cls: 'badge-high' };
          if (sc >= 62) return { en: 'Moderate', te: 'మధ్యస్థం', cls: 'badge-mod' };
          return { en: 'Low', te: 'తక్కువ', cls: 'badge-less' };
        };

        const reasonsEn = [];
        const reasonsTe = [];
        if (soilScore >= 85) {
          reasonsEn.push('Strong fit for ' + soil.name + ' (' + soil.drainage.toLowerCase() + ' drainage, ' + soil.waterRetention.toLowerCase() + ' water retention).');
          reasonsTe.push(soil.nameTe + ' కు అత్యంత అనుకూలం (' + soil.waterRetentionTe + ').');
        } else if (soilScore >= 65) {
          reasonsEn.push('Good fit for ' + soil.name + ' with proper field drainage and organic matter.');
          reasonsTe.push('సరైన నీటి పారుదల, సేంద్రియ ఎరువులతో ' + soil.nameTe + ' లో సాగు చేయవచ్చు.');
        }
        if (seasonScore >= 85) {
          reasonsEn.push('Ideal for the current ' + seasonKey + ' season in ' + (seasonInfo ? seasonInfo.zoneLabelEn : 'your region') + '.');
          reasonsTe.push('ప్రస్తుత ' + (seasonInfo ? seasonInfo.labelTe : seasonKey) + ' కాలానికి బాగా సరిపోతుంది.');
        }
        if (locMatch) {
          reasonsEn.push('Widely suited to ' + loc.district + ' regional growing conditions.');
          reasonsTe.push(loc.district + ' ప్రాంత పరిస్థితులకు అనుకూలమైన పంట.');
        }
        if (weather && weatherScore >= 76) {
          reasonsEn.push('Matches live temperature (' + tempVal + '°C) in ' + (loc.raw || loc.district) + '.');
          reasonsTe.push('ప్రస్తుత ఉష్ణోగ్రత (' + tempVal + '°C) ఈ పంటకు అనుకూలం.');
        }
        if (waterMatchNoteEn) {
          reasonsEn.push(waterMatchNoteEn);
          reasonsTe.push(waterMatchNoteTe);
        }

        const mlProb = mlProbs && typeof mlProbs[crop.id] === 'number' ? mlProbs[crop.id] : null;

        return {
          crop: crop,
          score: totalScore,
          soilScore: soilScore,
          soilCompat: compatLabel(soilScore),
          seasonScore: seasonScore,
          seasonCompat: compatLabel(seasonScore),
          weatherScore: weatherScore,
          weatherCompat: weatherScore !== null ? compatLabel(weatherScore) : { en: 'Unavailable', te: 'అందుబాటులో లేదు', cls: 'badge-demo' },
          weatherNoteEn: weatherNoteEn,
          weatherNoteTe: weatherNoteTe,
          locScore: locScore,
          locMatch: locMatch,
          waterScore: waterScore,
          mlProbability: mlProb,
          reasonsEn: reasonsEn,
          reasonsTe: reasonsTe
        };
      });

      evaluated.sort(function (a, b) { return b.score - a.score; });
      const top3 = evaluated.slice(0, 3);

      // Build explicit explanation of why #1 crop ranks highest
      let topReasonEn = '';
      let topReasonTe = '';
      if (top3[0]) {
        const best = top3[0];
        const partsEn = [best.crop.name + ' ranks #1 because it combines'];
        const factorsEn = ['strong ' + soil.name + ' compatibility (' + best.soilCompat.en + ')',
          seasonKey + ' seasonal alignment (' + best.seasonCompat.en + ')'];
        if (best.locMatch) factorsEn.push('regional suitability in ' + loc.district);
        if (best.weatherScore !== null) factorsEn.push('live weather match (' + tempVal + '°C)');
        if (best.waterScore !== null && best.waterScore >= 80) factorsEn.push('match with your water availability');
        topReasonEn = partsEn[0] + ' ' + factorsEn.join(', ') + '.';

        const factorsTe = [soil.nameTe + ' కు మంచి అనుకూలత', (seasonInfo ? seasonInfo.labelTe : seasonKey) + ' కాలానికి తగిన ఎంపిక'];
        if (best.locMatch) factorsTe.push(loc.district + ' ప్రాంత అనుకూలత');
        if (best.weatherScore !== null) factorsTe.push('ప్రస్తుత వాతావరణం (' + tempVal + '°C) అనుకూలత');
        topReasonTe = best.crop.nameTe + ' మొదటి స్థానంలో నిలిచింది — కారణం: ' + factorsTe.join(', ') + '.';
      }

      return {
        ready: true,
        status: 'recommended',
        top3: top3,
        soil: soil,
        location: loc,
        seasonInfo: seasonInfo,
        weatherUsed: !!weather,
        waterAvailability: water,
        mlModelUsed: mlProbs ? mlModelName : null,
        topReasonEn: topReasonEn,
        topReasonTe: topReasonTe
      };
    }
  };
})();
