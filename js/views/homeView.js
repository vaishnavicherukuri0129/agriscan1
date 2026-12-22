/**
 * Scan2Farm AI - Home Landing Page View
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

window.Scan2Farm.views.home = {
  render: function () {
    const ic = window.Scan2Farm.icon;
    const t = window.Scan2Farm.t;
    const soils = window.Scan2Farm.SOILS;

    const features = [
      { route: 'scanner', icon: 'camera', tone: '', title: 'AI Soil Scanning', titleTe: 'AI నేల స్కానింగ్', desc: 'Capture via camera or upload a bare-soil photograph for two-stage soil verification and classification once a trained ML model is connected.' },
      { route: 'recommend', icon: 'sprout', tone: '', title: 'Smart Crop Recommendations', titleTe: 'స్మార్ట్ పంట సిఫార్సులు', desc: 'Enter verified soil type, pH, N, P, K, rainfall, and location for validated crop recommendations when a dataset/model is connected.' },
      { route: 'yield', icon: 'trending', tone: 'amber', title: 'Crop Yield Prediction', titleTe: 'దిగుబడి అంచనా', desc: 'Interface ready for validated yield prediction models using your entered crop, land area, soil, and weather data.' },
      { route: 'weather', icon: 'cloudRain', tone: 'blue', title: 'Weather-Based Alerts', titleTe: 'వాతావరణ హెచ్చరికలు', desc: 'Track temperature, rainfall, humidity, irrigation reminders, and heavy-rain/heatwave alerts with optional live Open-Meteo sync.' },
      { route: 'telugu', icon: 'volume', tone: 'earth', title: 'Telugu Voice Assistance', titleTe: 'తెలుగు వాయిస్ సహాయం', desc: 'Switch between English & Telugu anytime and hear Telugu messages read aloud with the browser Web Speech API (te-IN).' },
      { route: 'compare', icon: 'scale', tone: '', title: 'Crop Comparison', titleTe: 'పంటల పోలిక', desc: 'Compare 2 or 3 crops side-by-side once validated crop recommendation and yield models are connected.' }
    ];

    const isTe = window.Scan2Farm.state.lang === 'te';

    return '' +
      '<section class="hero-card">' +
      '  <img class="hero-bg" src="assets/images/hero-farm.jpg" alt="Lush green farmland in Andhra Pradesh">' +
      '  <div class="hero-scrim"></div>' +
      '  <div class="hero-inner">' +
      '    <div class="hero-tagline">' + ic('leaf', 15) + ' ' + t('tagline') + '</div>' +
      '    <h1 class="hero-title">' + t('hero_title') + '</h1>' +
      '    <p class="hero-desc">' + t('hero_desc') + '</p>' +
      '    <div class="hero-actions">' +
      '      <button class="btn btn-primary btn-lg" data-nav="scanner">' + ic('camera', 19) + ' ' + t('btn_start_scan') + '</button>' +
      '      <button class="btn btn-lg hero-btn-ghost" data-nav="dashboard">' + ic('dashboard', 19) + ' ' + t('btn_explore_dash') + '</button>' +
      '      <button class="btn btn-lg hero-btn-ghost" id="btn-scroll-how">' + ic('info', 19) + ' ' + t('btn_how_works') + '</button>' +
      '    </div>' +
      '    <div class="hero-stats">' +
      '      <div class="hero-stat"><strong>6</strong><span>Soil Categories</span></div>' +
      '      <div class="hero-stat"><strong>10</strong><span>Key AP Crops</span></div>' +
      '      <div class="hero-stat"><strong>21</strong><span>AP Districts</span></div>' +
      '      <div class="hero-stat"><strong>EN + తె</strong><span>Voice Support</span></div>' +
      '    </div>' +
      '  </div>' +
      '</section>' +

      '<div class="section-header">' +
      '  <div>' +
      '    <div class="eyebrow">' + ic('sparkles', 13) + ' Core Capabilities</div>' +
      '    <h2 class="page-title">Everything a Farmer Needs in One Place</h2>' +
      '  </div>' +
      '</div>' +

      '<div class="grid-3">' +
      features.map(function (f) {
        return '<div class="feature-card" data-nav="' + f.route + '" tabindex="0" role="button">' +
          '<div class="feature-icon-box ' + f.tone + '">' + ic(f.icon, 24) + '</div>' +
          '<h3>' + (isTe ? f.titleTe : f.title) + '</h3>' +
          '<p>' + f.desc + '</p>' +
          '<div class="feature-link">Open module ' + ic('arrowRight', 15) + '</div>' +
          '</div>';
      }).join('') +
      '</div>' +

      '<section id="how-it-works" class="mt-24">' +
      '  <div class="section-header">' +
      '    <div>' +
      '      <div class="eyebrow">' + ic('layers', 13) + ' Simple Workflow</div>' +
      '      <h2 class="page-title">How It Works in 3 Easy Steps</h2>' +
      '    </div>' +
      '  </div>' +
      '  <div class="steps-grid">' +
      '    <div class="step-card">' +
      '      <div class="step-num">1</div>' +
      '      <h3>Scan Your Soil</h3>' +
      '      <p>Capture a clear close-up photograph of bare soil using your camera or upload an image for soil verification and classification.</p>' +
      '    </div>' +
      '    <div class="step-card">' +
      '      <div class="step-num">2</div>' +
      '      <h3>Enter Land &amp; Soil Details</h3>' +
      '      <p>Enter your own State, District, Village, land area, verified soil type, pH, N, P, K, rainfall, temperature, and season.</p>' +
      '    </div>' +
      '    <div class="step-card">' +
      '      <div class="step-num">3</div>' +
      '      <h3>Get Verified Guidance</h3>' +
      '      <p>View validated crop recommendations and yield estimates once trained models are connected, plus weather alerts and Telugu voice assistance.</p>' +
      '    </div>' +
      '  </div>' +
      '</section>' +

      '<section class="mt-24">' +
      '  <div class="section-header">' +
      '    <div>' +
      '      <div class="eyebrow">' + ic('layers', 13) + ' Soil Reference</div>' +
      '      <h2 class="page-title">Andhra Pradesh Soil Categories</h2>' +
      '    </div>' +
      '    <button class="btn btn-secondary btn-sm" data-nav="scanner">Open Soil Scanner ' + ic('arrowRight', 14) + '</button>' +
      '  </div>' +
      '  <div class="soil-strip">' +
      soils.map(function (s) {
        return '<div class="soil-mini-card" data-nav="scanner">' +
          '<img src="' + s.image + '" alt="' + s.name + '">' +
          '<span>' + s.name + '</span>' +
          '</div>';
      }).join('') +
      '  </div>' +
      '</section>';
  },

  bind: function () {
    const howBtn = document.getElementById('btn-scroll-how');
    if (howBtn) {
      howBtn.addEventListener('click', function () {
        const el = document.getElementById('how-it-works');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }
};
