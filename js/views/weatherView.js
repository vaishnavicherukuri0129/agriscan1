/**
 * Scan2Farm AI - Live Weather & Regional Agricultural Season View
 *
 * - Automatically uses the farmer's registered location (never asks again)
 * - Displays ONLY real API weather data + 7-day forecast (no fake/demo numbers)
 * - Displays regional agricultural season (Kharif / Rabi / Zaid) & sowing calendar
 * - Full English | తెలుగు support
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

  let autoFetchAttemptedFor = '';

  window.Scan2Farm.views.weather = {
    render: function () {
      const ic = window.Scan2Farm.icon;
      const t = window.Scan2Farm.t;
      const lang = window.Scan2Farm.state.lang === 'te' ? 'te' : 'en';
      const isTe = lang === 'te';

      const loc = window.Scan2Farm.locationSync.getSavedLocation();
      const season = window.Scan2Farm.seasonService.getCurrentSeason(loc);
      const wStatus = window.Scan2Farm.weatherService.getStatus();
      const w = wStatus.data;

      const locBanner = '' +
        '<div class="card mb-18">' +
        '  <div class="space-between" style="flex-wrap:wrap;gap:12px">' +
        '    <div style="display:flex;align-items:center;gap:12px;min-width:0">' +
        '      <div class="feature-icon-box" style="margin:0;width:44px;height:44px">' + ic('mapPin', 20) + '</div>' +
        '      <div style="min-width:0">' +
        '        <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase;letter-spacing:0.04em">' + t('label_registered_location') + '</div>' +
        '        <div style="font-size:1.05rem;font-weight:700;color:var(--primary-ink)">' + (loc.raw ? esc(loc.raw) : t('no_location_saved')) + '</div>' +
        (w && w.resolvedName ? '<div class="text-xs text-muted">' + t('label_resolved_station') + ': ' + esc(w.resolvedName) + '</div>' : '') +
        '      </div>' +
        '    </div>' +
        '    <div class="flex-row">' +
        '      <button type="button" class="btn btn-secondary btn-sm" data-nav="profile">' + ic('edit', 14) + ' ' + t('btn_update_location') + '</button>' +
        '      <button type="button" class="btn btn-primary btn-sm" id="btn-refresh-weather">' + ic('refresh', 14) + ' ' + t('btn_refresh_weather') + '</button>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      // Live weather block — strictly NO fake values
      let weatherHtml = '';
      if (wStatus.loading) {
        weatherHtml = '' +
          '<div class="card card-elevated mb-18" style="text-align:center;padding:34px 20px">' +
          '  <div class="s2f-spinner" style="margin:0 auto 12px"></div>' +
          '  <strong style="color:var(--primary-ink)">' + t('weather_loading') + '</strong>' +
          '  <div class="text-sm text-muted" style="margin-top:4px">' + esc(loc.raw) + '</div>' +
          '</div>';
      } else if (w && w.available) {
        const forecastCards = (w.forecast || []).map(function (day, idx) {
          const dayLabel = idx === 0
            ? (isTe ? 'ఈరోజు' : 'Today')
            : window.Scan2Farm.weatherService.formatDayShort(day.date, lang);
          const condTxt = isTe ? day.conditionTe : day.conditionEn;
          return '' +
            '<div class="forecast-day">' +
            '  <div class="forecast-date">' + esc(dayLabel) + '</div>' +
            '  <div class="forecast-icon">' + ic(day.icon || 'cloud', 22) + '</div>' +
            '  <div class="forecast-temps"><strong>' + day.tempMax + '°</strong> <span>' + day.tempMin + '°</span></div>' +
            '  <div class="forecast-rain">' + ic('droplet', 12) + ' ' + day.rainfallMm + ' mm' + (day.rainProb !== null ? ' · ' + day.rainProb + '%' : '') + '</div>' +
            '  <div class="forecast-cond">' + esc(condTxt) + '</div>' +
            '</div>';
        }).join('');

        weatherHtml = '' +
          '<div class="weather-hero mb-18">' +
          '  <div>' +
          '    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
          '      <span class="badge badge-live">' + ic('checkCircle', 12) + ' ' + esc(isTe ? w.sourceLabelTe : w.sourceLabelEn) + '</span>' +
          (w.fetchedAt ? '<span style="font-size:0.8rem;color:#dcfce7">' + esc(w.fetchedAt) + '</span>' : '') +
          '    </div>' +
          '    <div class="weather-temp">' + w.temp + '°C</div>' +
          '    <div style="font-size:1.05rem;font-weight:700;margin-top:6px">' + esc(isTe ? w.conditionTe : w.conditionEn) + '</div>' +
          '  </div>' +
          '  <div class="grid-3" style="gap:12px;min-width:270px">' +
          '    <div class="weather-stat-box">' + ic('cloudRain', 22) + '<div class="weather-stat-val">' + w.rainfallMm + ' mm</div><div class="weather-stat-lbl">' + t('weather_rain_now') + '</div></div>' +
          '    <div class="weather-stat-box">' + ic('droplet', 22) + '<div class="weather-stat-val">' + w.humidity + '%</div><div class="weather-stat-lbl">' + t('weather_humidity') + '</div></div>' +
          '    <div class="weather-stat-box">' + ic('wind', 22) + '<div class="weather-stat-val">' + w.windKmh + ' km/h</div><div class="weather-stat-lbl">' + t('weather_wind') + '</div></div>' +
          '  </div>' +
          '</div>' +

          '<div class="card card-elevated mb-18">' +
          '  <div class="space-between mb-12">' +
          '    <h3 class="card-title" style="margin:0">' + ic('calendar', 18) + ' ' + t('weather_forecast_title') + '</h3>' +
          '    <span class="text-xs text-muted"><strong>' + t('weather_7day_rain') + ':</strong> ' + w.weeklyRainMm + ' mm</span>' +
          '  </div>' +
          '  <div class="forecast-strip">' + forecastCards + '</div>' +
          '</div>' +

          '<div class="mb-18">' +
          '  <div class="space-between mb-12">' +
          '    <h3 class="card-title" style="margin:0">' + ic('alert', 18) + ' ' + t('weather_alerts_title') + '</h3>' +
          '    <button type="button" class="btn btn-accent btn-sm" id="btn-speak-weather-te">' + ic('volume', 15) + ' ' + t('speak_telugu') + '</button>' +
          '  </div>' +
          (w.alerts || []).map(function (a) {
            return '<div class="alert-card ' + a.severity + '">' +
              '  <div class="alert-icon">' + ic(a.icon, 21) + '</div>' +
              '  <div style="flex:1">' +
              '    <strong style="font-size:0.98rem;color:var(--text)">' + esc(isTe ? a.titleTe : a.titleEn) + '</strong>' +
              '    <p class="text-sm" style="margin:6px 0 0">' + esc(isTe ? a.messageTe : a.messageEn) + '</p>' +
              '  </div>' +
              '</div>';
          }).join('') +
          '</div>';
      } else {
        weatherHtml = '' +
          '<div class="card card-elevated mb-18">' +
          '  <div class="notice-banner notice-amber">' +
          '    ' + ic('alert', 22) +
          '    <div>' +
          '      <strong>' + t('weather_unavailable_title') + '</strong>' +
          '      <div class="text-sm" style="margin-top:4px">' + esc(wStatus.error || t('weather_unavailable_desc')) + '</div>' +
          '      <div class="text-xs text-muted" style="margin-top:6px">' + t('weather_no_fake_note') + '</div>' +
          '    </div>' +
          '  </div>' +
          '</div>';
      }

      // Agricultural Season Calendar Card
      const seasonHtml = '' +
        '<div class="card card-elevated">' +
        '  <div class="space-between mb-12" style="flex-wrap:wrap;gap:10px">' +
        '    <div>' +
        '      <div class="eyebrow">' + ic('calendar', 13) + ' ' + t('season_eyebrow') + '</div>' +
        '      <h3 class="card-title" style="margin:4px 0 0;font-size:1.25rem">' + esc(isTe ? season.labelTe : season.labelEn) + '</h3>' +
        '    </div>' +
        '    <span class="badge badge-high">' + ic('checkCircle', 12) + ' ' + esc(isTe ? season.monthNameTe : season.monthNameEn) + ' · ' + t('season_current_badge') + '</span>' +
        '  </div>' +
        '  <div class="grid-2 mb-12" style="gap:12px">' +
        '    <div class="mini-stat">' +
        '      <span>' + t('season_zone_label') + '</span>' +
        '      <strong>' + esc(isTe ? season.zoneLabelTe : season.zoneLabelEn) + '</strong>' +
        '    </div>' +
        '    <div class="mini-stat">' +
        '      <span>' + t('season_sowing_window') + '</span>' +
        '      <strong>' + esc(isTe ? season.sowingTe : season.sowingEn) + '</strong>' +
        '    </div>' +
        '  </div>' +
        '  <p class="text-sm" style="margin:0 0 14px">' + esc(isTe ? season.noteTe : season.noteEn) + '</p>' +
        '  <div class="season-strip">' +
        season.allWindows.map(function (sw) {
          return '<div class="season-pill ' + (sw.isActive ? 'active' : '') + '">' +
            '  <strong>' + esc(isTe ? sw.labelTe : sw.labelEn) + '</strong>' +
            '  <span>' + esc(isTe ? sw.sowingTe : sw.sowingEn) + '</span>' +
            '</div>';
        }).join('') +
        '  </div>' +
        '  <div class="flex-row mt-18">' +
        '    <button type="button" class="btn btn-primary" data-nav="recommend">' + ic('sprout', 16) + ' ' + t('btn_view_top3') + '</button>' +
        '  </div>' +
        '</div>';

      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('cloudRain', 13) + ' ' + t('weather_eyebrow') + '</div>' +
        '    <h2 class="page-title">' + t('weather_page_title') + '</h2>' +
        '    <p class="page-subtitle">' + t('weather_page_sub') + '</p>' +
        '  </div>' +
        '</div>' +
        locBanner +
        weatherHtml +
        seasonHtml;
    },

    bind: function () {
      const loc = window.Scan2Farm.locationSync.getSavedLocation();
      const current = window.Scan2Farm.weatherService.getCurrent();
      const wStatus = window.Scan2Farm.weatherService.getStatus();

      const triggerFetch = function (force) {
        window.Scan2Farm.weatherService.fetchLive(force).then(function () {
          if (window.Scan2Farm.state.route === 'weather') {
            window.Scan2Farm.renderCurrentView();
          }
        }).catch(function () {
          if (window.Scan2Farm.state.route === 'weather') {
            window.Scan2Farm.renderCurrentView();
          }
        });
        window.Scan2Farm.renderCurrentView();
      };

      const refreshBtn = document.getElementById('btn-refresh-weather');
      if (refreshBtn) {
        refreshBtn.addEventListener('click', function () {
          autoFetchAttemptedFor = loc.raw;
          triggerFetch(true);
        });
      }

      const speakBtn = document.getElementById('btn-speak-weather-te');
      if (speakBtn && current) {
        speakBtn.addEventListener('click', function () {
          const msg = (loc.raw || '') + ' వాతావరణం: ఉష్ణోగ్రత ' + current.temp + ' డిగ్రీలు, తేమ ' + current.humidity + ' శాతం. ' +
            (current.alerts || []).map(function (a) { return a.titleTe + '. ' + a.messageTe; }).join(' ');
          window.Scan2Farm.speechService.speak(msg, 'te-IN', speakBtn);
        });
      }

      // Auto-fetch once per registered location when opening Weather view
      if (loc.raw && !current && !wStatus.loading && autoFetchAttemptedFor !== loc.raw) {
        autoFetchAttemptedFor = loc.raw;
        triggerFetch(false);
      }
    }
  };
})();
