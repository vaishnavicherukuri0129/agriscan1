/**
 * Scan2Farm AI - Telugu Voice Assistance View
 * Uses Web Speech API (speechSynthesis) with explicit `te-IN` language,
 * async voice detection, clear no-voice warning, custom Read Aloud, and Stop Speaking.
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

(function () {
  let customTextDraft = '';

  function updateStatusBanner(state, message) {
    const box = document.getElementById('te-live-status');
    if (!box) return;
    if (!message) {
      box.style.display = 'none';
      return;
    }
    let cls = 'notice-blue';
    let iconName = 'info';
    if (state === 'speaking') {
      cls = 'notice-green';
      iconName = 'volume';
    } else if (state === 'no_telugu_voice' || state === 'warning') {
      cls = 'notice-amber';
      iconName = 'alert';
    } else if (state === 'error') {
      cls = 'notice-red';
      iconName = 'alert';
    } else if (state === 'stopped' || state === 'idle') {
      cls = 'notice-green';
      iconName = 'checkCircle';
    }
    box.className = 'notice-banner ' + cls + ' mb-18';
    box.innerHTML = window.Scan2Farm.icon(iconName, 18) + '<div>' + message + '</div>';
    box.style.display = 'flex';
  }

  function buildVoiceBadgeHtml() {
    const ic = window.Scan2Farm.icon;
    const speech = window.Scan2Farm.speechService;
    if (!speech.isSupported()) {
      return '<span class="badge badge-less">' + ic('alert', 12) + ' Speech Synthesis Not Supported</span>';
    }
    const teVoice = speech.getTeluguVoice();
    if (teVoice) {
      return '<span class="badge badge-high">' + ic('checkCircle', 12) + ' Telugu Voice: ' + teVoice.name + '</span>';
    }
    return '<span class="badge badge-demo">' + ic('alert', 12) + ' No Telugu (te-IN) Voice Installed</span>';
  }

  window.Scan2Farm.views.telugu = {
    cleanup: function () {
      window.Scan2Farm.speechService.setStatusListener(null);
    },

    render: function () {
      const ic = window.Scan2Farm.icon;
      const s = window.Scan2Farm.state;
      const p = s.profile;
      const soil = window.Scan2Farm.getSoilById(p.soilId);
      const speech = window.Scan2Farm.speechService;
      const hasTe = speech.hasTeluguVoice();
      const ttsSupported = speech.isSupported();
      const w = window.Scan2Farm.weatherService.getData(p, s.weatherScenario, s.liveWeather);

      const soilTeText = soil
        ? soil.explanationTe
        : 'ఇంకా ధృవీకరించిన నేల రకం ఎంచుకోబడలేదు. నేల ఫలితం తెలుసుకోవడానికి దయచేసి శిక్షణ పొందిన మోడల్‌తో స్కాన్ చేయండి.';
      const soilTitleTe = soil ? soil.nameTe : 'నేల రకం ఇంకా ఎంచుకోబడలేదు';

      const cropCardTe = window.Scan2Farm.cropEngine.isAvailable()
        ? 'మీ నేలకు సరిపోయే పంటలను ఇక్కడ చూడవచ్చు.'
        : 'మీ నేలకు సరిపోయే పంటలను ఇక్కడ చూడవచ్చు. ప్రస్తుతానికి ధృవీకరించిన వ్యవసాయ డేటాసెట్ లేదా AI మోడల్ కనెక్ట్ చేయబడలేదు.';

      const noVoiceBanner = (!ttsSupported)
        ? '<div class="notice-banner notice-red mb-18" id="te-voice-compat">' +
          '  ' + ic('alert', 19) +
          '  <div><strong>Speech Synthesis Not Supported:</strong> This browser does not support the Web Speech API (<code>speechSynthesis</code>). Please open Scan2Farm AI in Chrome, Edge, or Safari.</div>' +
          '</div>'
        : (!hasTe)
          ? '<div class="notice-banner notice-amber mb-18" id="te-voice-compat">' +
            '  ' + ic('alert', 19) +
            '  <div><strong>No Telugu (te-IN) Voice Installed:</strong> Your browser supports Web Speech API, but no Telugu voice was found on this device. Clicking Speak will request <code>lang="te-IN"</code> and display a notice instead of failing silently. To hear clear Telugu speech on Windows, go to <strong>Settings → Time &amp; Language → Speech → Add voices → Telugu (India)</strong>, then restart the browser.</div>' +
            '</div>'
          : '';

      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('volume', 13) + ' Telugu Language &amp; Voice Support</div>' +
        '    <h2 class="page-title">తెలుగు సహాయకుడు (Telugu Assistant)</h2>' +
        '    <p class="page-subtitle">Simple spoken agricultural guidance using the browser Web Speech API (<code>te-IN</code>).</p>' +
        '  </div>' +
        '  <div class="flex-row">' +
        '    <span id="te-voice-badge">' + buildVoiceBadgeHtml() + '</span>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="te-refresh-voices">' + ic('refresh', 14) + ' Check Voice</button>' +
        '    <button type="button" class="btn btn-danger-soft btn-sm" id="te-stop-all">' + ic('stop', 14) + ' Stop Speaking</button>' +
        '  </div>' +
        '</div>' +

        noVoiceBanner +
        '<div id="te-live-status" class="notice-banner notice-blue mb-18" style="display:none"></div>' +

        '<div class="card card-elevated mb-18">' +
        '  <div class="space-between">' +
        '    <div>' +
        '      <h3 class="card-title" style="margin:0">' + ic('globe', 18) + ' Language &amp; Speech Controls</h3>' +
        '      <p class="text-sm text-muted" style="margin:4px 0 0">Toggle main UI language between English and Telugu, and adjust speaking speed.</p>' +
        '    </div>' +
        '    <div class="flex-row">' +
        '      <button type="button" class="btn ' + (s.lang === 'en' ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-set-lang="en">English UI</button>' +
        '      <button type="button" class="btn ' + (s.lang === 'te' ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-set-lang="te">తెలుగు UI</button>' +
        '      <label class="text-sm flex-row" style="gap:6px;margin-left:8px">' +
        '        <span>Speed:</span>' +
        '        <input type="range" id="te-speed" min="0.7" max="1.2" step="0.05" value="' + (s.speechRate || 0.92) + '">' +
        '        <strong id="te-speed-val">' + (s.speechRate || 0.92) + 'x</strong>' +
        '      </label>' +
        '    </div>' +
        '  </div>' +
        '</div>' +

        '<div class="grid-3 mb-18">' +
        '  <div class="card">' +
        '    <h3 class="card-title">' + ic('layers', 18) + ' Soil Information in Telugu</h3>' +
        '    <p class="phrase-te" style="font-size:0.98rem">' + soilTitleTe + '</p>' +
        '    <p class="text-sm text-muted">' + soilTeText + '</p>' +
        '    <button type="button" class="btn btn-primary btn-sm" id="te-read-soil">' + ic('volume', 15) + ' తెలుగులో వినండి</button>' +
        '  </div>' +
        '  <div class="card">' +
        '    <h3 class="card-title">' + ic('sprout', 18) + ' Crop Guidance in Telugu</h3>' +
        '    <p class="phrase-te" style="font-size:0.98rem">మీ నేలకు సరిపోయే పంటలను ఇక్కడ చూడవచ్చు.</p>' +
        '    <p class="text-sm text-muted">' + cropCardTe + '</p>' +
        '    <button type="button" class="btn btn-primary btn-sm" id="te-read-recs">' + ic('volume', 15) + ' పంట సిఫార్సులు వినండి</button>' +
        '  </div>' +
        '  <div class="card">' +
        '    <h3 class="card-title">' + ic('cloudRain', 18) + ' Weather Alert in Telugu</h3>' +
        '    <p class="phrase-te" style="font-size:0.98rem">' + w.alerts[0].titleTe + '</p>' +
        '    <p class="text-sm text-muted">' + w.alerts[0].messageTe + '</p>' +
        '    <button type="button" class="btn btn-accent btn-sm" id="te-read-weather">' + ic('volume', 15) + ' వాతావరణ హెచ్చరిక వినండి</button>' +
        '  </div>' +
        '</div>' +

        '<h3 class="card-title mb-12">' + ic('volume', 19) + ' Quick Farmer Voice Messages</h3>' +
        '<div class="grid-2">' +
        window.Scan2Farm.TELUGU_PHRASES.map(function (ph, idx) {
          return '<div class="phrase-card">' +
            '  <div><div class="phrase-te">' + ph.te + '</div><div class="phrase-en">' + ph.en + '</div></div>' +
            '  <button type="button" class="btn btn-soft btn-sm" data-phrase-idx="' + idx + '">' + ic('volume', 16) + ' Speak</button>' +
            '</div>';
        }).join('') +
        '</div>' +

        '<div class="card mt-18">' +
        '  <h3 class="card-title">' + ic('sparkles', 18) + ' Speak Any Custom Telugu Message</h3>' +
        '  <div class="flex-row" style="align-items:stretch">' +
        '    <input id="te-custom-input" class="form-control" style="flex:1" value="' + customTextDraft.replace(/"/g, '&quot;') + '" aria-label="Custom Telugu message">' +
        '    <button type="button" class="btn btn-primary" id="te-speak-custom">' + ic('volume', 17) + ' Read Aloud</button>' +
        '    <button type="button" class="btn btn-danger-soft" id="te-stop-custom">' + ic('stop', 16) + ' Stop Speaking</button>' +
        '  </div>' +
        '</div>';
    },

    bind: function () {
      const speech = window.Scan2Farm.speechService;

      speech.setStatusListener(function (state, msg) {
        if (state === 'voices_ready') {
          const badge = document.getElementById('te-voice-badge');
          if (badge) badge.innerHTML = buildVoiceBadgeHtml();
          const compat = document.getElementById('te-voice-compat');
          if (compat && speech.hasTeluguVoice()) compat.style.display = 'none';
          return;
        }
        updateStatusBanner(state, msg);
      });

      // Trigger async voice refresh so newly loaded browser voices update the badge
      speech.ensureVoices().then(function () {
        const badge = document.getElementById('te-voice-badge');
        if (badge) badge.innerHTML = buildVoiceBadgeHtml();
        const compat = document.getElementById('te-voice-compat');
        if (compat && speech.hasTeluguVoice()) compat.style.display = 'none';
      });

      const speedEl = document.getElementById('te-speed');
      const speedVal = document.getElementById('te-speed-val');
      if (speedEl) {
        speedEl.addEventListener('input', function () {
          const v = Number(speedEl.value);
          window.Scan2Farm.state.speechRate = v;
          if (speedVal) speedVal.textContent = v + 'x';
          window.Scan2Farm.saveState();
        });
      }

      document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          window.Scan2Farm.setLanguage(btn.dataset.setLang);
        });
      });

      const stopBtn = document.getElementById('te-stop-all');
      if (stopBtn) stopBtn.addEventListener('click', function () { speech.stop(); });

      const refreshBtn = document.getElementById('te-refresh-voices');
      if (refreshBtn) {
        refreshBtn.addEventListener('click', function () {
          speech.ensureVoices().then(function () {
            const badge = document.getElementById('te-voice-badge');
            if (badge) badge.innerHTML = buildVoiceBadgeHtml();
            const compat = document.getElementById('te-voice-compat');
            const teVoice = speech.getTeluguVoice();
            if (teVoice) {
              if (compat) compat.style.display = 'none';
              updateStatusBanner('idle', 'Telugu voice ready: ' + teVoice.name + ' (' + teVoice.lang + ')');
              window.Scan2Farm.toast('Telugu voice detected: ' + teVoice.name, 'success');
            } else {
              updateStatusBanner('no_telugu_voice', 'Still no Telugu (te-IN) voice found on this browser/device. Available voices: ' + speech.getVoices().length + '. Install Telugu (India) in OS Speech settings and restart the browser.');
              window.Scan2Farm.toast('No Telugu (te-IN) voice installed yet.', 'warning');
            }
          });
        });
      }

      const stopCustomBtn = document.getElementById('te-stop-custom');
      if (stopCustomBtn) stopCustomBtn.addEventListener('click', function () { speech.stop(); });

      const rSoil = document.getElementById('te-read-soil');
      if (rSoil) {
        rSoil.addEventListener('click', function () {
          const soil = window.Scan2Farm.getSoilById(window.Scan2Farm.state.profile.soilId);
          const msg = soil
            ? soil.explanationTe
            : 'ఇంకా ధృవీకరించిన నేల రకం ఎంచుకోబడలేదు. నేల ఫలితం తెలుసుకోవడానికి దయచేసి శిక్షణ పొందిన మోడల్‌తో స్కాన్ చేయండి.';
          speech.speak(msg, 'te-IN', rSoil);
        });
      }

      const rRec = document.getElementById('te-read-recs');
      if (rRec) {
        rRec.addEventListener('click', function () {
          speech.speak(speech.buildRecommendationSummaryTe(), 'te-IN', rRec);
        });
      }

      const rWeather = document.getElementById('te-read-weather');
      if (rWeather) {
        rWeather.addEventListener('click', function () {
          const w = window.Scan2Farm.weatherService.getData(
            window.Scan2Farm.state.profile,
            window.Scan2Farm.state.weatherScenario,
            window.Scan2Farm.state.liveWeather
          );
          speech.speak(w.alerts[0].titleTe + '. ' + w.alerts[0].messageTe, 'te-IN', rWeather);
        });
      }

      document.querySelectorAll('[data-phrase-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.dataset.phraseIdx);
          const phrase = window.Scan2Farm.TELUGU_PHRASES[idx];
          if (phrase && phrase.te) {
            speech.speak(phrase.te, 'te-IN', btn);
          }
        });
      });

      const customInput = document.getElementById('te-custom-input');
      if (customInput) {
        customInput.addEventListener('input', function () {
          customTextDraft = customInput.value;
        });
      }

      const customBtn = document.getElementById('te-speak-custom');
      if (customBtn) {
        customBtn.addEventListener('click', function () {
          const txt = customInput ? customInput.value.trim() : '';
          speech.speak(txt, 'te-IN', customBtn);
        });
      }
    }
  };
})();
