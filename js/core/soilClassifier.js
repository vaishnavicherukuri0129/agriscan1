/**
 * Scan2Farm AI - Soil Image Analysis & Two-Stage Trained Model Client
 *
 * Priority order when scanning an image:
 *   1. Explicitly registered trained JS provider (`registerProvider` + `setActiveProvider`)
 *   2. Local Flask backend (`POST /predict`) when running with trained Keras models
 *   3. Local browser TensorFlow.js models (`models/soil_detector` + `models/soil_model`)
 *   4. Universal Image-Based Visual Soil Analysis fallback (when no CNN soil-image
 *      model is installed — note that the user's uploaded `archive.zip` contains
 *      tabular `Crop_recommendation.csv`, not labeled soil photos):
 *        - Accepts ANY soil photograph (JPG, PNG, WebP, or camera capture)
 *        - Computes real client-side Canvas image metrics:
 *            * Dominant RGB & hex color
 *            * HSV hue, saturation, brightness
 *            * Luminance texture contrast & Laplacian sharpness
 *        - Matches against the 6 reference visual soil profiles (Sandy, Clay,
 *          Loamy, Silty, Black, Red) using perceptual RGB/HSV/texture similarity
 *        - ALWAYS clearly labelled as `status: 'visual_analysis'` (Estimated Visual
 *          Analysis — NOT a trained CNN or laboratory soil test)
 *        - NEVER fabricates AI accuracy or confidence percentages
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const providers = {};
  let activeProviderName = null;
  let backendUrl = (typeof window !== 'undefined' && window.location && window.location.protocol.indexOf('http') === 0)
    ? ''
    : 'http://localhost:5000';
  let minConfidence = 0.65;
  let soilThreshold = 0.65;
  let nonSoilThreshold = 0.35;

  let tfDetector = null;
  let tfDetectorMeta = null;
  let tfDetectorChecked = false;

  let tfTypeModel = null;
  let tfTypeLabels = null;
  let tfTypeMeta = null;
  let tfTypeChecked = false;

  // Perceptual visual reference profiles strictly for the fallback visual image analyzer
  const VISUAL_SOIL_REFS = {
    sandy: { r: 196, g: 164, b: 118, s: 0.38, v: 0.77, tex: 28 },
    clay:  { r: 146, g: 88,  b: 62,  s: 0.56, v: 0.57, tex: 16 },
    loamy: { r: 96,  g: 72,  b: 50,  s: 0.45, v: 0.38, tex: 24 },
    silty: { r: 148, g: 138, b: 122, s: 0.17, v: 0.58, tex: 15 },
    black: { r: 60,  g: 55,  b: 51,  s: 0.14, v: 0.24, tex: 18 },
    red:   { r: 176, g: 82,  b: 52,  s: 0.68, v: 0.69, tex: 24 }
  };

  function isHttpOrigin() {
    return typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');
  }

  function formatSoilName(rawLabel) {
    const clean = String(rawLabel || '').trim().replace(/[_-]+/g, ' ');
    if (!clean) return 'Unknown Soil';
    const titled = clean.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    return /\bsoil\b/i.test(titled) ? titled : (titled + ' Soil');
  }

  function mapLabelToSoil(label) {
    if (!label) return null;
    const low = String(label).trim().toLowerCase();
    const list = window.Scan2Farm.SOILS || [];
    const matched = list.find(function (s) {
      return s.id === low || s.name.toLowerCase() === low || s.name.toLowerCase().replace(' soil', '') === low;
    });
    if (matched) return matched;
    return {
      id: low.replace(/[^a-z0-9]+/g, '_'),
      name: formatSoilName(label),
      nameTe: '',
      image: 'assets/images/soil-loamy.jpg',
      explanationTe: formatSoilName(label) + '. ఖచ్చితమైన నేల పోషకాల కోసం ప్రయోగశాల మట్టి పరీక్ష చేయించండి.'
    };
  }

  function filterValidSoilPredictions(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (item) {
      return item && item.label && typeof item.probability === 'number';
    }).map(function (item) {
      const s = mapLabelToSoil(item.label);
      return { id: s.id, name: s.name, probability: item.probability };
    });
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const d = max - min;
    const s = max === 0 ? 0 : d / max;
    let h = 0;
    if (max !== min) {
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h * 360, s: s, v: max };
  }

  function analyzeImagePixels(imgEl) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imgEl, 0, 0, size, size);

    const data = ctx.getImageData(0, 0, size, size).data;
    const gray = new Float32Array(size * size);
    const start = Math.floor(size * 0.1);
    const end = Math.floor(size * 0.9);
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    const lumas = [];

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = (y * size + x) * 4;
        const r = data[p], g = data[p + 1], b = data[p + 2], a = data[p + 3];
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        gray[y * size + x] = l;
        if (a >= 100 && x >= start && x < end && y >= start && y < end) {
          rSum += r; gSum += g; bSum += b;
          lumas.push(l);
          count++;
        }
      }
    }

    if (count === 0) {
      throw new Error('Could not read pixels from this image.');
    }

    // Laplacian variance for focus/sharpness measurement
    let lapSum = 0, lapSq = 0, lapN = 0;
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const idx = y * size + x;
        const lap = gray[idx - size] + gray[idx + size] + gray[idx - 1] + gray[idx + 1] - 4 * gray[idx];
        lapSum += lap; lapSq += lap * lap; lapN++;
      }
    }
    const lapMean = lapSum / lapN;
    const sharpness = Math.max(0, Math.round(((lapSq / lapN) - lapMean * lapMean) * 10) / 10);

    const rAvg = rSum / count;
    const gAvg = gSum / count;
    const bAvg = bSum / count;
    const lMean = lumas.reduce(function (a, b) { return a + b; }, 0) / lumas.length;
    const lVar = lumas.reduce(function (a, b) { return a + Math.pow(b - lMean, 2); }, 0) / lumas.length;
    const textureStd = Math.round(Math.sqrt(lVar) * 10) / 10;
    const hsv = rgbToHsv(rAvg, gAvg, bAvg);

    const hex = '#' + [rAvg, gAvg, bAvg].map(function (n) {
      return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    }).join('');

    return {
      r: Math.round(rAvg),
      g: Math.round(gAvg),
      b: Math.round(bAvg),
      hex: hex,
      hue: Math.round(hsv.h),
      saturation: Math.round(hsv.s * 100) / 100,
      brightness: Math.round(lMean),
      textureStd: textureStd,
      sharpness: sharpness,
      textureLabel: textureStd >= 30 ? 'Coarse / Granular' : textureStd >= 18 ? 'Medium / Crumbly' : 'Fine / Smooth',
      clarityLabel: sharpness >= 120 ? 'Sharp' : sharpness >= 40 ? 'Moderate' : 'Soft / Low focus'
    };
  }

  function runVisualSoilAnalysis(imgEl) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        try {
          const feats = analyzeImagePixels(imgEl);
          const soils = window.Scan2Farm.SOILS || [];
          const scored = soils.map(function (soil) {
            const ref = VISUAL_SOIL_REFS[soil.id] || { r: 128, g: 100, b: 80, s: 0.3, v: 0.5, tex: 20 };
            const dr = feats.r - ref.r;
            const dg = feats.g - ref.g;
            const db = feats.b - ref.b;
            const rgbDist = Math.sqrt(dr * dr * 1.1 + dg * dg + db * db * 0.9);
            const satDist = Math.abs(feats.saturation - ref.s) * 80;
            const texDist = Math.abs(feats.textureStd - ref.tex) * 0.5;
            const total = rgbDist + satDist + texDist;
            const similarity = Math.max(5, Math.min(99, Math.round(100 - total * 0.45)));
            return { soil: soil, distance: total, similarity: similarity };
          }).sort(function (a, b) { return a.distance - b.distance; });

          const top = scored[0].soil;
          const cropCsvInfo = window.Scan2Farm.CROP_NB_MODEL
            ? 'Crop recommendation uses your uploaded Crop_recommendation.csv (2,200 rows, 22 crops) once you enter N, P, K, pH, temperature, humidity, and rainfall.'
            : '';

          resolve({
            available: true,
            isDemo: true,
            status: 'visual_analysis',
            provider: 'canvas-visual-analyzer',
            modelName: 'Visual Soil Analyzer (no CNN soil-image model installed)',
            isSoil: null,
            confidence: null, // Never fabricate ML confidence percentages
            estimatedSoilId: top.id,
            soil: top,
            features: feats,
            visualMatches: scored.slice(0, 4).map(function (x) {
              return { id: x.soil.id, name: x.soil.name, similarity: x.similarity };
            }),
            message: 'Estimated visual match from image color, brightness, texture contrast, and sharpness. ' + cropCsvInfo
          });
        } catch (err) {
          reject(err);
        }
      }, 380);
    });
  }

  function imageToTensor(imgEl, inputSize) {
    const h = (inputSize && inputSize[0]) || 224;
    const w = (inputSize && inputSize[1]) || 224;
    return window.tf.browser.fromPixels(imgEl, 3)
      .resizeBilinear([h, w])
      .toFloat()
      .div(127.5)
      .sub(1.0)
      .expandDims(0);
  }

  async function imageToJpegBlob(imgEl) {
    const canvas = document.createElement('canvas');
    const w = imgEl.naturalWidth || imgEl.width || 224;
    const h = imgEl.naturalHeight || imgEl.height || 224;
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(imgEl, 0, 0, w, h);
    return new Promise(function (resolve) {
      canvas.toBlob(resolve, 'image/jpeg', 0.94);
    });
  }

  async function fetchBackendHealth(timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 1200) : null;
    try {
      const resp = await fetch(backendUrl + '/health', {
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (!resp.ok) return null;
      return await resp.json();
    } catch (e) {
      if (timer) clearTimeout(timer);
      return null;
    }
  }

  async function callBackendPredict(imgEl) {
    const blob = await imageToJpegBlob(imgEl);
    if (!blob) return null;
    const fd = new FormData();
    fd.append('image', blob, 'soil.jpg');
    const resp = await fetch(backendUrl + '/predict', { method: 'POST', body: fd });
    if (resp.status === 503) return await resp.json();
    if (!resp.ok) {
      const errData = await resp.json().catch(function () { return {}; });
      throw new Error(errData.error || ('Backend returned HTTP ' + resp.status));
    }
    return await resp.json();
  }

  async function ensureLocalTfDetector() {
    if (!isHttpOrigin() || typeof window.tf === 'undefined') return null;
    if (tfDetector) return tfDetector;
    if (tfDetectorChecked) return null;
    tfDetectorChecked = true;
    try {
      const metaResp = await fetch('models/soil_detector/meta.json');
      tfDetectorMeta = metaResp.ok ? await metaResp.json() : {};
      tfDetector = await window.tf.loadLayersModel('models/soil_detector/model.json');
      return tfDetector;
    } catch (e) {
      tfDetector = null;
      tfDetectorMeta = null;
      return null;
    }
  }

  async function ensureLocalTfTypeModel() {
    if (!isHttpOrigin() || typeof window.tf === 'undefined') return null;
    if (tfTypeModel && Array.isArray(tfTypeLabels)) return tfTypeModel;
    if (tfTypeChecked) return null;
    tfTypeChecked = true;
    try {
      const labelsResp = await fetch('models/soil_model/labels.json');
      if (!labelsResp.ok) return null;
      tfTypeLabels = await labelsResp.json();
      const metaResp = await fetch('models/soil_model/meta.json');
      tfTypeMeta = metaResp.ok ? await metaResp.json() : {};
      tfTypeModel = await window.tf.loadLayersModel('models/soil_model/model.json');
      return tfTypeModel;
    } catch (e) {
      tfTypeModel = null;
      tfTypeLabels = null;
      tfTypeMeta = null;
      return null;
    }
  }

  async function runLocalTfPipeline(imgEl, onProgress) {
    if (typeof onProgress === 'function') onProgress('Running trained binary soil detector...');
    const detector = await ensureLocalTfDetector();
    if (!detector) return null;

    const dSize = (tfDetectorMeta && tfDetectorMeta.inputSize) || [224, 224];
    const sThresh = (tfDetectorMeta && typeof tfDetectorMeta.soilThreshold === 'number')
      ? tfDetectorMeta.soilThreshold
      : soilThreshold;
    const nsThresh = (tfDetectorMeta && typeof tfDetectorMeta.nonSoilThreshold === 'number')
      ? tfDetectorMeta.nonSoilThreshold
      : nonSoilThreshold;

    const soilProb = window.tf.tidy(function () {
      const input = imageToTensor(imgEl, dSize);
      return Number(detector.predict(input).dataSync()[0]);
    });

    if (soilProb <= nsThresh) {
      return {
        available: true,
        status: 'invalid_image',
        isSoil: false,
        soilProbability: soilProb,
        confidence: null,
        soil: null,
        message: 'This image does not appear to contain soil. Please upload a clear bare-soil photograph.'
      };
    }

    if (soilProb < sThresh) {
      return {
        available: true,
        status: 'insufficient_evidence',
        isSoil: null,
        soilProbability: soilProb,
        confidence: null,
        soil: null,
        message: 'Unable to verify whether this image contains soil. Please upload a clearer, closer bare-soil photograph.'
      };
    }

    if (typeof onProgress === 'function') onProgress('Soil verified. Running trained soil-type model...');
    const typeModel = await ensureLocalTfTypeModel();
    if (!typeModel || !Array.isArray(tfTypeLabels)) {
      return {
        available: true,
        status: 'soil_verified_no_stage2',
        isSoil: true,
        soilProbability: soilProb,
        confidence: null,
        soil: null,
        estimatedSoilId: null,
        message: 'Valid soil photograph detected. Soil-type classification model is not installed.'
      };
    }

    const tSize = (tfTypeMeta && tfTypeMeta.inputSize) || [224, 224];
    const tMinConf = (tfTypeMeta && typeof tfTypeMeta.minConfidence === 'number')
      ? tfTypeMeta.minConfidence
      : minConfidence;

    const ranked = window.tf.tidy(function () {
      const input = imageToTensor(imgEl, tSize);
      const probs = typeModel.predict(input).dataSync();
      const list = [];
      for (let i = 0; i < probs.length; i++) {
        list.push({ label: tfTypeLabels[i] || ('class_' + i), probability: Number(probs[i]) });
      }
      list.sort(function (a, b) { return b.probability - a.probability; });
      return list;
    });

    const top = ranked[0];
    const soilObj = top ? mapLabelToSoil(top.label) : null;
    if (!top || top.probability < tMinConf || !soilObj) {
      return {
        available: true,
        status: 'insufficient_evidence',
        isSoil: true,
        soilProbability: soilProb,
        confidence: top ? top.probability : null,
        soil: null,
        estimatedSoilId: null,
        message: 'Unable to identify the soil type. Please upload a clearer soil photograph.'
      };
    }

    return {
      available: true,
      status: 'classified',
      isSoil: true,
      provider: 'local-tfjs-soil-model',
      modelName: (tfTypeMeta && tfTypeMeta.modelName) || 'scan2farm_soil_type_classifier',
      soilProbability: soilProb,
      confidence: top.probability,
      rawLabel: soilObj.id,
      estimatedSoilId: soilObj.id,
      soil: soilObj,
      soilPredictions: filterValidSoilPredictions(ranked),
      message: 'Soil category classified by a trained Stage 2 soil-type model.'
    };
  }

  function normalizeBackendResponse(raw) {
    if (!raw) return null;
    if (raw.status === 'invalid_image') {
      return {
        available: true,
        status: 'invalid_image',
        isSoil: false,
        soilProbability: typeof raw.soilProbability === 'number' ? raw.soilProbability : null,
        confidence: null,
        soil: null,
        message: raw.message || 'This image does not appear to contain soil. Please upload a clear bare-soil photograph.'
      };
    }
    if (raw.status === 'soil_verified_no_stage2') {
      return {
        available: true,
        status: 'soil_verified_no_stage2',
        isSoil: true,
        soilProbability: typeof raw.soilProbability === 'number' ? raw.soilProbability : null,
        confidence: null,
        soil: null,
        estimatedSoilId: null,
        message: 'Valid soil photograph detected. Soil-type classification model is not installed.'
      };
    }
    if (raw.status === 'detector_unavailable' || raw.status === 'models_unavailable') {
      return null;
    }
    if (raw.status === 'insufficient_evidence') {
      return {
        available: true,
        status: 'insufficient_evidence',
        isSoil: raw.isSoil,
        soilProbability: typeof raw.soilProbability === 'number' ? raw.soilProbability : null,
        confidence: typeof raw.confidence === 'number' ? raw.confidence : null,
        soil: null,
        estimatedSoilId: null,
        message: raw.message || 'Unable to identify the soil type. Please upload a clearer soil photograph.'
      };
    }
    if (raw.status === 'classified') {
      const conf = typeof raw.confidence === 'number' ? raw.confidence : null;
      const soilObj = raw.soil || mapLabelToSoil(raw.estimatedSoilId || raw.label);
      if (conf === null || conf < minConfidence || !soilObj) {
        return {
          available: true,
          status: 'insufficient_evidence',
          isSoil: true,
          confidence: conf,
          soil: null,
          estimatedSoilId: null,
          message: 'Unable to identify the soil type. Please upload a clearer soil photograph.'
        };
      }
      return {
        available: true,
        status: 'classified',
        isSoil: true,
        provider: raw.provider || 'flask-mobilenetv2',
        modelName: raw.modelName || 'scan2farm_soil_type_classifier',
        soilProbability: typeof raw.soilProbability === 'number' ? raw.soilProbability : null,
        confidence: conf,
        rawLabel: soilObj.id,
        estimatedSoilId: soilObj.id,
        soil: soilObj,
        soilPredictions: filterValidSoilPredictions(raw.topPredictions),
        message: 'Soil category classified by a trained Stage 2 soil-type model.'
      };
    }
    return raw;
  }

  window.Scan2Farm.soilClassifier = {
    registerProvider: function (name, fn) {
      if (name && typeof fn === 'function') providers[name] = fn;
    },
    setActiveProvider: function (name) {
      activeProviderName = name && providers[name] ? name : null;
    },
    setBackendUrl: function (url) {
      if (url) backendUrl = String(url).replace(/\/$/, '');
    },
    setMinConfidence: function (val) {
      const n = Number(val);
      if (!isNaN(n) && n > 0 && n <= 1) minConfidence = n;
    },
    setThresholds: function (opts) {
      if (!opts) return;
      if (typeof opts.soilThreshold === 'number') soilThreshold = opts.soilThreshold;
      if (typeof opts.nonSoilThreshold === 'number') nonSoilThreshold = opts.nonSoilThreshold;
      if (typeof opts.minConfidence === 'number') minConfidence = opts.minConfidence;
    },
    getMinConfidence: function () {
      return minConfidence;
    },
    getActiveProvider: function () {
      return activeProviderName;
    },
    hasTrainedModel: function () {
      return !!(activeProviderName && providers[activeProviderName]);
    },

    checkModelStatus: async function () {
      if (this.hasTrainedModel()) {
        return { stage1Ready: true, stage2Ready: true, source: activeProviderName };
      }

      if (isHttpOrigin()) {
        const health = await fetchBackendHealth(900);
        if (health && (health.detectorLoaded || health.modelLoaded)) {
          return {
            stage1Ready: !!health.detectorLoaded,
            stage2Ready: !!health.modelLoaded,
            source: 'flask-backend',
            labels: health.labels || []
          };
        }

        let s1 = false;
        let s2 = false;
        try {
          const dResp = await fetch('models/soil_detector/model.json', { method: 'HEAD' });
          s1 = dResp.ok;
        } catch (e) { /* ignore */ }
        try {
          const tResp = await fetch('models/soil_model/model.json', { method: 'HEAD' });
          s2 = tResp.ok;
        } catch (e) { /* ignore */ }

        return { stage1Ready: s1, stage2Ready: s2, source: (s1 || s2) ? 'local-tfjs' : null };
      }

      return { stage1Ready: false, stage2Ready: false, source: null };
    },

    classify: async function (imgEl, options) {
      const onProgress = options && options.onProgress;

      // 1. Explicitly registered trained JS provider
      if (activeProviderName && providers[activeProviderName]) {
        if (typeof onProgress === 'function') onProgress('Running registered trained soil model...');
        const customRaw = await providers[activeProviderName](imgEl, {
          minConfidence: minConfidence,
          soilThreshold: soilThreshold,
          nonSoilThreshold: nonSoilThreshold
        });
        const norm = normalizeBackendResponse(customRaw);
        if (norm) return norm;
      }

      // 2. Local Flask backend (POST /predict) when running with trained models
      if (isHttpOrigin()) {
        if (typeof onProgress === 'function') onProgress('Checking local soil ML backend...');
        const health = await fetchBackendHealth(1200);
        if (health && (health.detectorLoaded || health.modelLoaded)) {
          if (typeof onProgress === 'function') onProgress('Running trained two-stage soil models...');
          const raw = await callBackendPredict(imgEl);
          const norm = normalizeBackendResponse(raw);
          if (norm) return norm;
        }

        // 3. Local browser TensorFlow.js trained models
        if (typeof window.tf !== 'undefined') {
          const tfResult = await runLocalTfPipeline(imgEl, onProgress);
          if (tfResult) return tfResult;
        }
      }

      // 4. Universal client-side visual soil image analysis so ANY soil photo gets analyzed
      if (typeof onProgress === 'function') onProgress('Analyzing image color, texture & clarity...');
      return await runVisualSoilAnalysis(imgEl);
    }
  };
})();
