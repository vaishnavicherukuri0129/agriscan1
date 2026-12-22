/**
 * Scan2Farm AI - Top 3 Crop Recommendations + Cultivation Cost & Profit View
 *
 * Uses:
 *   - Actual soil prediction from the existing Soil Scanner (never modified!)
 *   - Farmer's registered location (reused automatically — no re-entering)
 *   - Live weather & 7-day forecast (no fake defaults)
 *   - Regional agricultural season (Kharif / Rabi / Zaid)
 *   - Optional water availability selector
 *   - Optional lab soil test values (N, P, K, pH) to run trained Crop_recommendation.csv model
 *   - Honest cultivation cost / yield / mandi price profit calculator
 *     (never invents market prices, cultivation costs, or yields; never guarantees profit)
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

(function () {
  function esc(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let autoWeatherTriedFor = '';
  let mandiFetchedKey = '';
  let showLabForm = false;

  function buildProfitBlock(item, lang, t, ic) {
    const isTe = lang === 'te';
    const crop = item.crop;
    const profit = window.Scan2Farm.profitService.calculate(crop.id, crop.unit);
    const entry = window.Scan2Farm.profitService.getUserEntry(crop.id);
    const fmt = window.Scan2Farm.profitService.formatINR;
    const unitLabel = isTe ? crop.unitTe : crop.unit;

    const mandiLine = profit.hasLivePrice
      ? '<strong style="color:var(--primary-ink)">' + fmt(profit.pricePerQuintal) + ' / ' + t('unit_quintal') + '</strong>' +
        '<div class="text-xs text-muted">' + esc(profit.priceSource) + (profit.priceMarket ? ' · ' + esc(profit.priceMarket) : '') + (profit.priceDate ? ' · ' + esc(profit.priceDate) : '') + '</div>'
      : '<div class="text-xs" style="color:var(--text-muted);font-weight:600">' + t('profit_price_unavailable') + '</div>';

    return '' +
      '<div class="profit-panel" data-profit-crop="' + crop.id + '">' +
      '  <div class="profit-head">' +
      '    <strong>' + ic('barChart', 15) + ' ' + t('profit_title') + '</strong>' +
      '    <span class="badge badge-demo">' + t('profit_approx_badge') + '</span>' +
      '  </div>' +

      '  <div class="profit-mandi-box">' +
      '    <span class="text-xs text-muted" style="font-weight:700">' + t('profit_mandi_label') + '</span>' +
      '    ' + mandiLine +
      '  </div>' +

      '  <div class="profit-inputs-grid">' +
      '    <div class="form-group">' +
      '      <label for="pf-cost-' + crop.id + '">' + t('profit_cost_label') + ' (₹)</label>' +
      '      <input id="pf-cost-' + crop.id + '" class="form-control profit-input" type="number" min="0" step="100" data-pf-crop="' + crop.id + '" data-pf-field="costPerAcre" value="' + esc(entry.costPerAcre) + '">' +
      '    </div>' +
      '    <div class="form-group">' +
      '      <label for="pf-yield-' + crop.id + '">' + t('profit_yield_label') + ' (' + esc(unitLabel) + ')</label>' +
      '      <input id="pf-yield-' + crop.id + '" class="form-control profit-input" type="number" min="0" step="0.5" data-pf-crop="' + crop.id + '" data-pf-field="yieldPerAcre" value="' + esc(entry.yieldPerAcre) + '">' +
      '    </div>' +
      (!profit.hasLivePrice
        ? '    <div class="form-group">' +
          '      <label for="pf-price-' + crop.id + '">' + t('profit_local_price_label') + ' (₹/' + t('unit_quintal') + ')</label>' +
          '      <input id="pf-price-' + crop.id + '" class="form-control profit-input" type="number" min="0" step="50" data-pf-crop="' + crop.id + '" data-pf-field="pricePerQuintal" value="' + esc(entry.pricePerQuintal) + '">' +
          '    </div>'
        : '') +
      '  </div>' +

      '  <div class="profit-results-row">' +
      '    <div class="mini-stat">' +
      '      <span>' + t('profit_gross_label') + '</span>' +
      '      <strong id="pf-gross-' + crop.id + '">' + (profit.grossRevenue !== null ? fmt(profit.grossRevenue) : t('not_available_short')) + '</strong>' +
      '    </div>' +
      '    <div class="mini-stat">' +
      '      <span>' + t('profit_net_label') + '</span>' +
      '      <strong id="pf-net-' + crop.id + '" style="color:' + (profit.netProfit === null ? 'var(--text-muted)' : (profit.netProfit >= 0 ? 'var(--primary)' : 'var(--danger)')) + '">' +
             (profit.netProfit !== null ? fmt(profit.netProfit) : t('not_available_short')) + '</strong>' +
      '    </div>' +
      '  </div>' +

      '  <div class="text-xs text-muted" style="margin-top:8px">' +
      '    ' + t('profit_formula_note') + (profit.isTonnes ? ' ' + t('profit_tonne_note') : '') + ' ' + t('profit_no_guarantee') +
      '  </div>' +
      '</div>';
  }

  window.Scan2Farm.views.recommend = {
    render: function () {
      const ic = window.Scan2Farm.icon;
      const t = window.Scan2Farm.t;
      const s = window.Scan2Farm.state;
      const p = s.profile || {};
      const lang = s.lang === 'te' ? 'te' : 'en';
      const isTe = lang === 'te';

      const loc = window.Scan2Farm.locationSync.getSavedLocation();
      const season = window.Scan2Farm.seasonService.getCurrentSeason(loc);
      const wStatus = window.Scan2Farm.weatherService.getStatus();
      const weather = wStatus.data;
      const soil = window.Scan2Farm.getSoilById(p.soilId);

      // Context strip showing exact inputs pulled from existing scanner + registration + live weather + season
      const contextStrip = '' +
        '<div class="grid-4 mb-18">' +
        '  <div class="card stat-card">' +
        '    <div class="stat-label">' + ic('layers', 14) + ' ' + t('ctx_soil') + '</div>' +
        '    <div class="stat-value" style="font-size:1.05rem">' + (soil ? esc(isTe ? soil.nameTe : soil.name) : t('ctx_not_scanned')) + '</div>' +
        '    <button type="button" class="btn btn-ghost btn-sm" style="padding:4px 0;margin-top:4px;justify-content:flex-start" data-nav="scanner">' + (soil ? t('btn_rescan_soil') : t('btn_open_scanner')) + ' ' + ic('arrowRight', 13) + '</button>' +
        '  </div>' +
        '  <div class="card stat-card">' +
        '    <div class="stat-label">' + ic('mapPin', 14) + ' ' + t('label_registered_location') + '</div>' +
        '    <div class="stat-value" style="font-size:1.02rem">' + (loc.raw ? esc(loc.raw) : t('no_location_saved')) + '</div>' +
        '    <button type="button" class="btn btn-ghost btn-sm" style="padding:4px 0;margin-top:4px;justify-content:flex-start" data-nav="profile">' + t('btn_update_location') + ' ' + ic('arrowRight', 13) + '</button>' +
        '  </div>' +
        '  <div class="card stat-card">' +
        '    <div class="stat-label">' + ic('cloudRain', 14) + ' ' + t('ctx_weather') + '</div>' +
        '    <div class="stat-value" style="font-size:1.02rem">' + (weather ? (weather.temp + '°C · ' + weather.humidity + '% RH') : (wStatus.loading ? t('weather_loading_short') : t('ctx_weather_unavail'))) + '</div>' +
        '    <div class="text-xs text-muted" style="margin-top:4px">' + (weather ? (t('weather_7day_rain') + ': ' + weather.weeklyRainMm + ' mm') : '<button type="button" class="btn btn-ghost btn-sm" style="padding:0" id="rec-fetch-weather">' + t('btn_refresh_weather') + '</button>') + '</div>' +
        '  </div>' +
        '  <div class="card stat-card">' +
        '    <div class="stat-label">' + ic('calendar', 14) + ' ' + t('ctx_season') + '</div>' +
        '    <div class="stat-value" style="font-size:1.02rem">' + esc(isTe ? season.labelTe : season.labelEn) + '</div>' +
        '    <div class="text-xs text-muted" style="margin-top:4px">' + esc(isTe ? season.sowingTe : season.sowingEn) + '</div>' +
        '  </div>' +
        '</div>';

      // Optional water availability selector (one clean dropdown)
      const waterBar = '' +
        '<div class="card mb-18">' +
        '  <div class="space-between" style="flex-wrap:wrap;gap:12px">' +
        '    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
        '      <label for="rec-water-select" style="font-weight:700;color:var(--primary-ink);font-size:0.9rem">' + ic('droplet', 15) + ' ' + t('label_water_availability') + '</label>' +
        '      <select id="rec-water-select" class="form-control" style="width:auto;min-width:210px">' +
        '        <option value=""' + (!p.waterAvailability ? ' selected' : '') + '>' + t('water_opt_any') + '</option>' +
        '        <option value="rainfed"' + (p.waterAvailability === 'rainfed' ? ' selected' : '') + '>' + t('water_opt_rainfed') + '</option>' +
        '        <option value="low"' + (p.waterAvailability === 'low' ? ' selected' : '') + '>' + t('water_opt_low') + '</option>' +
        '        <option value="moderate"' + (p.waterAvailability === 'moderate' ? ' selected' : '') + '>' + t('water_opt_moderate') + '</option>' +
        '        <option value="high"' + (p.waterAvailability === 'high' ? ' selected' : '') + '>' + t('water_opt_high') + '</option>' +
        '        <option value="irrigated"' + (p.waterAvailability === 'irrigated' ? ' selected' : '') + '>' + t('water_opt_irrigated') + '</option>' +
        '      </select>' +
        '    </div>' +
        '    <div class="flex-row">' +
        '      <button type="button" class="btn btn-secondary btn-sm" id="btn-toggle-lab-form">' + ic('flask', 14) + ' ' + (showLabForm ? t('btn_hide_lab_form') : t('btn_show_lab_form')) + '</button>' +
        '      <button type="button" class="btn btn-primary btn-sm" id="rec-go-assistant">' + ic('sparkles', 14) + ' ' + t('nav_assistant') + '</button>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      // Optional soil lab test drawer (feeds the real trained Crop_recommendation.csv model)
      const mlProfile = {
        nitrogen: p.nitrogen,
        phosphorus: p.phosphorus,
        potassium: p.potassium,
        ph: p.ph,
        temperature: weather ? weather.temp : p.temperature,
        humidity: weather ? weather.humidity : p.humidity,
        rainfall: weather ? weather.weeklyRainMm : p.rainfall
      };
      const labSection = showLabForm ? ('' +
        '<form class="card card-elevated mb-18" id="rec-lab-form" novalidate>' +
        '  <h3 class="card-title mb-12">' + ic('flask', 17) + ' ' + t('lab_form_title') + '</h3>' +
        '  <p class="text-sm text-muted" style="margin-top:-6px">' + t('lab_form_desc') + '</p>' +
        '  <div class="form-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">' +
        '    <div class="form-group"><label for="lab-n">Nitrogen N</label><input id="lab-n" class="form-control" type="number" min="0" max="1000" value="' + esc(p.nitrogen) + '"></div>' +
        '    <div class="form-group"><label for="lab-p">Phosphorus P</label><input id="lab-p" class="form-control" type="number" min="0" max="500" value="' + esc(p.phosphorus) + '"></div>' +
        '    <div class="form-group"><label for="lab-k">Potassium K</label><input id="lab-k" class="form-control" type="number" min="0" max="1000" value="' + esc(p.potassium) + '"></div>' +
        '    <div class="form-group"><label for="lab-ph">Soil pH</label><input id="lab-ph" class="form-control" type="number" step="0.1" min="0" max="14" value="' + esc(p.ph) + '"></div>' +
        '  </div>' +
        '  <div class="flex-row mt-12">' +
        '    <button type="submit" class="btn btn-primary btn-sm">' + ic('checkCircle', 15) + ' ' + t('btn_apply_lab') + '</button>' +
        '    <button type="button" class="btn btn-ghost btn-sm" id="btn-clear-lab">' + t('btn_clear') + '</button>' +
        '  </div>' +
        '</form>') : '';

      // Main Top 3 Crop Recommendation Result
      const result = window.Scan2Farm.cropEngine.recommendTop3({
        soilId: p.soilId,
        location: loc,
        seasonInfo: season,
        weather: weather,
        waterAvailability: p.waterAvailability,
        profile: mlProfile
      });
      window.Scan2Farm.views.recommend._lastTop3 = result;

      let mainHtml = '';
      if (!result.ready) {
        mainHtml = '' +
          '<div class="card card-elevated" style="text-align:center;padding:40px 24px">' +
          '  <div class="feature-icon-box" style="margin:0 auto 14px;width:58px;height:58px">' + ic('camera', 26) + '</div>' +
          '  <h3 style="margin:0 0 8px;color:var(--primary-ink)">' + t('rec_scan_first_title') + '</h3>' +
          '  <p class="text-sm text-muted" style="max-width:520px;margin:0 auto 18px">' + esc(isTe ? result.messageTe : result.messageEn) + '</p>' +
          '  <button type="button" class="btn btn-primary btn-lg" data-nav="scanner">' + ic('camera', 18) + ' ' + t('btn_start_scan') + '</button>' +
          '</div>';
      } else {
        const cardsHtml = result.top3.map(function (item, idx) {
          const isBest = idx === 0;
          const crop = item.crop;
          const cropTitle = isTe ? crop.nameTe : crop.name;
          const reasons = isTe ? item.reasonsTe : item.reasonsEn;
          const durTxt = isTe ? crop.durationTe : crop.durationDays;
          const waterTxt = isTe ? crop.waterNeedTe : crop.waterNeed;

          return '' +
            '<article class="crop-card top3-card ' + (isBest ? 'is-best-crop' : '') + '">' +
            (isBest ? '<div class="best-crop-ribbon">' + ic('award', 14) + ' ' + t('rec_best_match') + '</div>' : '') +
            '  <div class="crop-card-img-wrap">' +
            '    <img src="' + crop.image + '" alt="' + esc(crop.name) + '">' +
            '    <span class="badge ' + (isBest ? 'badge-high' : 'badge-mod') + ' crop-rank-badge">#' + (idx + 1) + '</span>' +
            '  </div>' +
            '  <div class="crop-card-body">' +
            '    <h3 class="crop-card-title">' + esc(cropTitle) + '</h3>' +
            (reasons.length
              ? '<ul class="rec-reasons">' + reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>'
              : '') +
            '    <div class="compat-grid">' +
            '      <div class="compat-item"><span>' + t('compat_soil') + '</span><span class="badge ' + item.soilCompat.cls + '">' + esc(isTe ? item.soilCompat.te : item.soilCompat.en) + '</span></div>' +
            '      <div class="compat-item"><span>' + t('compat_weather') + '</span><span class="badge ' + item.weatherCompat.cls + '">' + esc(isTe ? item.weatherCompat.te : item.weatherCompat.en) + '</span></div>' +
            '      <div class="compat-item"><span>' + t('compat_season') + '</span><span class="badge ' + item.seasonCompat.cls + '">' + esc(isTe ? item.seasonCompat.te : item.seasonCompat.en) + '</span></div>' +
            '      <div class="compat-item"><span>' + t('compat_duration') + '</span><strong>' + esc(durTxt) + '</strong></div>' +
            '      <div class="compat-item"><span>' + t('compat_water') + '</span><strong>' + esc(waterTxt) + '</strong></div>' +
            (item.mlProbability !== null
              ? '<div class="compat-item"><span>' + t('compat_ml') + '</span><strong>' + Math.round(item.mlProbability * 100) + '%</strong></div>'
              : '') +
            '    </div>' +
            '    <div class="text-xs text-muted" style="margin-bottom:10px">' + esc(isTe ? item.weatherNoteTe : item.weatherNoteEn) + '</div>' +
            buildProfitBlock(item, lang, t, ic) +
            '  </div>' +
            '</article>';
        }).join('');

        const weatherDisclaimer = !result.weatherUsed
          ? '<div class="notice-banner notice-amber mb-18">' + ic('alert', 18) + '<div><strong>' + t('weather_unavailable_title') + ':</strong> ' + t('rec_weather_missing_note') + '</div></div>'
          : '';

        const mlNote = result.mlModelUsed
          ? '<div class="notice-banner notice-green mb-18">' + ic('checkCircle', 18) + '<div><strong>' + t('rec_ml_active_title') + '</strong> (' + esc(result.mlModelUsed) + ')</div></div>'
          : '';

        mainHtml = '' +
          weatherDisclaimer +
          mlNote +
          '<div class="card card-elevated best-why-box mb-18">' +
          '  <div class="space-between" style="flex-wrap:wrap;gap:12px">' +
          '    <div style="flex:1;min-width:240px">' +
          '      <div class="eyebrow">' + ic('award', 13) + ' ' + t('rec_why_top_eyebrow') + '</div>' +
          '      <p style="margin:6px 0 0;font-size:0.98rem;font-weight:600;color:var(--primary-ink)">' + esc(isTe ? result.topReasonTe : result.topReasonEn) + '</p>' +
          '    </div>' +
          '    <button type="button" class="btn btn-accent btn-sm" id="rec-speak-top3">' + ic('volume', 15) + ' ' + t('speak_telugu') + '</button>' +
          '  </div>' +
          '</div>' +
          '<div class="grid-3 top3-grid">' + cardsHtml + '</div>' +
          '<div class="notice-banner notice-blue mt-18">' +
          '  ' + ic('info', 18) +
          '  <div class="text-sm">' + t('rec_transparency_note') + '</div>' +
          '</div>';
      }

      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('sprout', 13) + ' ' + t('rec_eyebrow') + '</div>' +
        '    <h2 class="page-title">' + t('rec_page_title') + '</h2>' +
        '    <p class="page-subtitle">' + t('rec_page_sub') + '</p>' +
        '  </div>' +
        '</div>' +
        contextStrip +
        waterBar +
        labSection +
        mainHtml;
    },

    bind: function () {
      const s = window.Scan2Farm.state;
      const loc = window.Scan2Farm.locationSync.getSavedLocation();
      const wStatus = window.Scan2Farm.weatherService.getStatus();
      const weather = wStatus.data;

      // Auto-fetch live weather once when user opens Crop Recommendations directly
      if (loc.raw && !weather && !wStatus.loading && autoWeatherTriedFor !== loc.raw) {
        autoWeatherTriedFor = loc.raw;
        window.Scan2Farm.weatherService.fetchLive(false).then(function () {
          if (window.Scan2Farm.state.route === 'recommend') window.Scan2Farm.renderCurrentView();
        }).catch(function () {
          if (window.Scan2Farm.state.route === 'recommend') window.Scan2Farm.renderCurrentView();
        });
      }

      const fetchWeatherBtn = document.getElementById('rec-fetch-weather');
      if (fetchWeatherBtn) {
        fetchWeatherBtn.addEventListener('click', function () {
          autoWeatherTriedFor = loc.raw;
          window.Scan2Farm.weatherService.fetchLive(true).then(function () {
            window.Scan2Farm.renderCurrentView();
          }).catch(function () {
            window.Scan2Farm.renderCurrentView();
          });
          window.Scan2Farm.renderCurrentView();
        });
      }

      const waterSel = document.getElementById('rec-water-select');
      if (waterSel) {
        waterSel.addEventListener('change', function () {
          s.profile.waterAvailability = waterSel.value;
          window.Scan2Farm.saveState();
          window.Scan2Farm.renderCurrentView();
        });
      }

      const toggleLab = document.getElementById('btn-toggle-lab-form');
      if (toggleLab) {
        toggleLab.addEventListener('click', function () {
          showLabForm = !showLabForm;
          window.Scan2Farm.renderCurrentView();
        });
      }

      const goAssistant = document.getElementById('rec-go-assistant');
      if (goAssistant) {
        goAssistant.addEventListener('click', function () {
          window.Scan2Farm.navigate('assistant');
        });
      }

      const labForm = document.getElementById('rec-lab-form');
      if (labForm) {
        labForm.addEventListener('submit', function (e) {
          e.preventDefault();
          s.profile.nitrogen = document.getElementById('lab-n').value.trim();
          s.profile.phosphorus = document.getElementById('lab-p').value.trim();
          s.profile.potassium = document.getElementById('lab-k').value.trim();
          s.profile.ph = document.getElementById('lab-ph').value.trim();
          window.Scan2Farm.saveState();
          window.Scan2Farm.toast(window.Scan2Farm.t('toast_lab_saved'), 'success');
          window.Scan2Farm.renderCurrentView();
        });
      }

      const clearLab = document.getElementById('btn-clear-lab');
      if (clearLab) {
        clearLab.addEventListener('click', function () {
          s.profile.nitrogen = '';
          s.profile.phosphorus = '';
          s.profile.potassium = '';
          s.profile.ph = '';
          window.Scan2Farm.saveState();
          window.Scan2Farm.renderCurrentView();
        });
      }

      // Live Mandi price lookup once per top-3 crop set + location
      const lastRes = window.Scan2Farm.views.recommend._lastTop3;
      if (lastRes && lastRes.ready && lastRes.top3.length > 0) {
        const key = lastRes.top3.map(function (x) { return x.crop.id; }).join(',') + '|' + loc.raw;
        if (mandiFetchedKey !== key) {
          mandiFetchedKey = key;
          Promise.all(lastRes.top3.map(function (item) {
            return window.Scan2Farm.profitService.fetchMandiPrice(item.crop.id, loc.state || 'Andhra Pradesh', loc.district || '');
          })).then(function (results) {
            const anyLive = results.some(function (r) { return r && r.available; });
            if (anyLive && window.Scan2Farm.state.route === 'recommend') {
              window.Scan2Farm.renderCurrentView();
            }
          });
        }
      }

      // Instant reactive profit calculation when farmer enters cost / yield / local price
      document.querySelectorAll('.profit-input').forEach(function (inp) {
        inp.addEventListener('input', function () {
          const cid = inp.dataset.pfCrop;
          const field = inp.dataset.pfField;
          window.Scan2Farm.profitService.setUserEntry(cid, field, inp.value.trim());
          const crop = window.Scan2Farm.getCropById(cid);
          const calc = window.Scan2Farm.profitService.calculate(cid, crop ? crop.unit : 'quintals');
          const fmt = window.Scan2Farm.profitService.formatINR;
          const grossEl = document.getElementById('pf-gross-' + cid);
          const netEl = document.getElementById('pf-net-' + cid);
          const naTxt = window.Scan2Farm.t('not_available_short');
          if (grossEl) grossEl.textContent = calc.grossRevenue !== null ? fmt(calc.grossRevenue) : naTxt;
          if (netEl) {
            netEl.textContent = calc.netProfit !== null ? fmt(calc.netProfit) : naTxt;
            netEl.style.color = calc.netProfit === null ? 'var(--text-muted)' : (calc.netProfit >= 0 ? 'var(--primary)' : 'var(--danger)');
          }
        });
      });

      // Speak Top 3 summary in Telugu
      const speakBtn = document.getElementById('rec-speak-top3');
      if (speakBtn && lastRes && lastRes.ready) {
        speakBtn.addEventListener('click', function () {
          const names = lastRes.top3.map(function (it, i) { return (i + 1) + '. ' + it.crop.nameTe; }).join(', ');
          const msg = (lastRes.soil ? lastRes.soil.nameTe : '') + ' కోసం సూచించిన టాప్ 3 పంటలు: ' + names + '. ' + lastRes.topReasonTe;
          window.Scan2Farm.speechService.speak(msg, 'te-IN', speakBtn);
        });
      }
    }
  };
})();
