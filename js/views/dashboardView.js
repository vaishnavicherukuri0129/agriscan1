/**
 * Scan2Farm AI - Farmer Dashboard View
 * Shows only real saved user details and honest AI availability statuses.
 * No fake soil predictions, sample crop recommendations, or fabricated yield numbers.
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

window.Scan2Farm.views.dashboard = {
  render: function () {
    const ic = window.Scan2Farm.icon;
    const s = window.Scan2Farm.state;
    const p = s.profile;
    const user = window.Scan2Farm.authService ? window.Scan2Farm.authService.getCurrentUser() : null;
    const soil = window.Scan2Farm.getSoilById(p.soilId);
    const weather = window.Scan2Farm.weatherService.getData(p, s.weatherScenario, s.liveWeather);
    const cropReady = window.Scan2Farm.cropEngine.isAvailable();
    const yieldReady = window.Scan2Farm.yieldEngine.isAvailable();
    const soilReady = window.Scan2Farm.soilClassifier.hasTrainedModel();

    const greetingName = (user && user.fullName) ? user.fullName : (p.farmerName || 'Farmer');
    const locLine = p.district
      ? (p.village ? p.village + ', ' : '') + p.district + (p.state ? ', ' + p.state : '')
      : (user && user.location ? user.location : 'Location not entered yet');

    const historyHtml = s.scanHistory.length === 0
      ? '<p class="text-muted text-sm">No verified soil scans saved yet.</p>'
      : s.scanHistory.slice(0, 5).map(function (h) {
        const dt = new Date(h.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const sObj = window.Scan2Farm.getSoilById(h.soilId);
        return '<div class="history-item">' +
          '<img class="history-thumb" src="' + (h.thumbnail || (sObj ? sObj.image : 'assets/images/soil-loamy.jpg')) + '" alt="' + h.soilName + '">' +
          '<div class="history-meta"><strong>' + h.soilName + '</strong><span>' + dt + '</span></div>' +
          '<button class="btn btn-ghost btn-sm" title="Delete scan" data-del-history="' + h.id + '">' + ic('trash', 15) + '</button>' +
          '</div>';
      }).join('');

    return '' +
      '<div class="dash-welcome">' +
      '  <div>' +
      '    <div style="font-size:0.84rem;color:#bbf7d0;font-weight:600;margin-bottom:4px">' + ic('mapPin', 14) + ' ' + locLine + (p.season ? ' • ' + p.season + ' Season' : '') + '</div>' +
      '    <h2>Welcome, ' + greetingName + '!</h2>' +
      '    <p>' + (soil ? 'Selected soil: <strong>' + soil.name + '</strong>' : 'No verified soil type set yet') + (p.acres ? ' • Land area: <strong>' + p.acres + ' acres</strong>' : '') + '</p>' +
      '  </div>' +
      '  <div class="flex-row">' +
      '    <button class="btn btn-lg" style="background:#fff;color:#166534" data-nav="scanner">' + ic('camera', 18) + ' Soil Scanner</button>' +
      '    <button class="btn btn-lg hero-btn-ghost" id="dash-btn-report">' + ic('printer', 18) + ' Report</button>' +
      '  </div>' +
      '</div>' +

      '<div class="grid-4 mb-18">' +
      '  <div class="kpi-card">' +
      '    <div><div class="kpi-label">Soil Classifier</div><div class="kpi-value" style="font-size:1.15rem">' + (soilReady ? (soil ? soil.name : 'Ready') : 'Not Available') + '</div><div class="kpi-sub">' + (soilReady ? 'Trained model connected' : 'No trained ML model') + '</div></div>' +
      '    <div class="feature-icon-box earth">' + ic('layers', 20) + '</div>' +
      '  </div>' +
      '  <div class="kpi-card">' +
      '    <div><div class="kpi-label">Weather</div><div class="kpi-value">' + weather.temp + '°C</div><div class="kpi-sub">' + (weather.source === 'live' ? 'Live' : 'Demo scenario') + '</div></div>' +
      '    <div class="feature-icon-box blue">' + ic(weather.icon, 20) + '</div>' +
      '  </div>' +
      '  <div class="kpi-card">' +
      '    <div><div class="kpi-label">Crop Engine</div><div class="kpi-value" style="font-size:1.15rem">' + (cropReady ? 'Connected' : 'Not Available') + '</div><div class="kpi-sub">' + (cropReady ? 'Validated dataset' : 'Needs validated dataset') + '</div></div>' +
      '    <div class="feature-icon-box">' + ic('sprout', 20) + '</div>' +
      '  </div>' +
      '  <div class="kpi-card">' +
      '    <div><div class="kpi-label">Yield Model</div><div class="kpi-value" style="font-size:1.15rem">' + (yieldReady ? 'Connected' : 'Not Available') + '</div><div class="kpi-sub">' + (yieldReady ? 'Validated model' : 'No trained model') + '</div></div>' +
      '    <div class="feature-icon-box amber">' + ic('trending', 20) + '</div>' +
      '  </div>' +
      '</div>' +

      '<div class="grid-asym">' +
      '  <div class="card card-elevated">' +
      '    <h3 class="card-title">' + ic('sprout', 19) + ' Crop Recommendations Status</h3>' +
      (cropReady
        ? '<p class="text-sm text-muted">Validated crop recommendation provider is connected. Open Crop Recommendation to view results.</p>'
        : '<div class="notice-banner notice-amber" style="margin-bottom:12px">' + ic('alert', 17) + '<div>Genuine crop recommendations are not yet available because no validated agricultural dataset or trained ML model is connected. Sample crop scores have been removed.</div></div>') +
      '    <div class="flex-row">' +
      '      <button class="btn btn-primary btn-sm" data-nav="recommend">' + ic('sprout', 15) + ' Open Farmer Form</button>' +
      '      <button class="btn btn-secondary btn-sm" id="dash-speak-te">' + ic('volume', 15) + ' Speak in Telugu</button>' +
      '    </div>' +
      '  </div>' +

      '  <div class="card card-elevated">' +
      '    <div class="space-between mb-12">' +
      '      <h3 class="card-title" style="margin:0">' + ic('alert', 19) + ' Weather Alerts</h3>' +
      '      <span class="badge ' + (weather.source === 'live' ? 'badge-live' : 'badge-demo') + '">' + (weather.source === 'live' ? 'Live API' : 'Demo Data') + '</span>' +
      '    </div>' +
      weather.alerts.slice(0, 2).map(function (a) {
        return '<div class="alert-card ' + a.severity + '" style="padding:12px;margin-bottom:10px">' +
          '<div class="alert-icon">' + ic(a.icon, 18) + '</div>' +
          '<div><strong style="font-size:0.9rem">' + a.title + '</strong><p class="text-sm text-muted" style="margin:3px 0 0">' + a.message + '</p></div>' +
          '</div>';
      }).join('') +
      '    <button class="btn btn-secondary btn-sm" data-nav="weather">Open Weather Center ' + ic('arrowRight', 14) + '</button>' +
      '  </div>' +
      '</div>' +

      '<div class="grid-asym mt-18">' +
      '  <div class="card">' +
      '    <div class="space-between mb-12">' +
      '      <h3 class="card-title" style="margin:0">' + ic('history', 18) + ' Verified Soil Scan History</h3>' +
      '      <button class="btn btn-ghost btn-sm" data-nav="scanner">+ Open Scanner</button>' +
      '    </div>' +
      historyHtml +
      '  </div>' +

      '  <div class="card">' +
      '    <h3 class="card-title">' + ic('dashboard', 18) + ' Quick Access</h3>' +
      '    <div class="grid-2">' +
      '      <button class="btn btn-secondary" data-nav="scanner">' + ic('camera', 17) + ' Soil Scanner</button>' +
      '      <button class="btn btn-secondary" data-nav="recommend">' + ic('sprout', 17) + ' Crop Recommendation</button>' +
      '      <button class="btn btn-secondary" data-nav="yield">' + ic('trending', 17) + ' Yield Prediction</button>' +
      '      <button class="btn btn-secondary" data-nav="weather">' + ic('cloudRain', 17) + ' Weather Alerts</button>' +
      '      <button class="btn btn-secondary" data-nav="compare">' + ic('scale', 17) + ' Crop Comparison</button>' +
      '      <button class="btn btn-secondary" data-nav="telugu">' + ic('volume', 17) + ' Telugu Assistant</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';
  },

  bind: function () {
    const speakBtn = document.getElementById('dash-speak-te');
    if (speakBtn) {
      speakBtn.addEventListener('click', function () {
        window.Scan2Farm.speechService.speak(
          window.Scan2Farm.speechService.buildRecommendationSummaryTe(),
          'te-IN', speakBtn
        );
      });
    }
    const repBtn = document.getElementById('dash-btn-report');
    if (repBtn) repBtn.addEventListener('click', function () { window.Scan2Farm.openReport(); });

    document.querySelectorAll('[data-del-history]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.Scan2Farm.deleteScanHistory(btn.dataset.delHistory);
        window.Scan2Farm.renderCurrentView();
        window.Scan2Farm.toast('Removed scan from history.', 'info');
      });
    });
  }
};
