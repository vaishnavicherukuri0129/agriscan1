/**
 * Scan2Farm AI - Interactive AI Farming Assistant Chat View
 *
 * - Answers farmer questions using backend AI endpoint (`POST /api/assistant`)
 *   powered by GEMINI_API_KEY (or OPENAI_API_KEY) when configured in backend/.env
 * - Automatically falls back to the backend's honest rule-based farming guide
 *   when no API key is set or an external AI call fails
 * - Never claims live AI is connected when running in fallback mode
 * - Supports English and Telugu, loading indicators, and empty/error validation
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

(function () {
  let messages = [];
  let isSending = false;
  let draftInput = '';
  let inlineError = '';
  let statusInfo = null;
  let statusLoaded = false;
  let statusFetching = false;
  let shouldRefocus = false;

  function getApiUrl(path) {
    // When served by Flask (same origin), always use relative paths (e.g. /api/assistant).
    // Only fall back to http://127.0.0.1:5000 when opened via file:// or another dev server port.
    if (typeof window !== 'undefined' && window.location) {
      const proto = window.location.protocol;
      const port = String(window.location.port || '');
      if (proto === 'http:' || proto === 'https:') {
        if (port === '5000' || (port === '' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1')) {
          return path;
        }
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          return 'http://127.0.0.1:5000' + path;
        }
        return path;
      }
    }
    return 'http://127.0.0.1:5000' + path;
  }

  function fetchAssistantStatus() {
    if (statusLoaded || statusFetching) return;
    statusFetching = true;
    fetch(getApiUrl('/api/assistant/status'))
      .then(function (resp) {
        if (resp.status === 404) {
          return { available: false, aiConfigured: false, provider: 'stale', mode: 'stale' };
        }
        if (!resp.ok) throw new Error('status_http_' + resp.status);
        return resp.json();
      })
      .then(function (data) {
        statusInfo = data;
        statusLoaded = true;
      })
      .catch(function () {
        statusInfo = { available: false, aiConfigured: false, provider: 'offline', mode: 'offline' };
        statusLoaded = true;
      })
      .finally(function () {
        statusFetching = false;
        if (window.Scan2Farm.state.route === 'assistant' && !isSending) {
          window.Scan2Farm.renderCurrentView();
        }
      });
  }

  function esc(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatReplyHtml(txt) {
    return esc(txt)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  function getModeBadgeHtml(isTe) {
    if (!statusInfo) {
      return '<span class="badge badge-mod">' + (isTe ? 'స్థితిని తనిఖీ చేస్తోంది...' : 'Checking mode...') + '</span>';
    }
    if (statusInfo.mode === 'stale') {
      return '<span class="badge badge-low">' + (isTe ? 'పాత సర్వర్ — రీస్టార్ట్ చేయండి' : 'Old Server — Restart Flask') + '</span>';
    }
    if (statusInfo.mode === 'offline') {
      return '<span class="badge badge-low">' + (isTe ? 'సర్వర్ ఆఫ్‌లైన్' : 'Backend Offline') + '</span>';
    }
    if (statusInfo.aiConfigured) {
      const label = statusInfo.provider === 'gemini' ? 'Gemini AI Configured' : 'OpenAI Configured';
      return '<span class="badge badge-high">' + (isTe ? ('AI సిద్ధంగా ఉంది (' + esc(statusInfo.provider) + ')') : label) + '</span>';
    }
    return '<span class="badge badge-mod">' + (isTe ? 'రూల్-బేస్డ్ ఫాల్‌బ్యాక్ మోడ్' : 'Rule-Based Fallback Mode') + '</span>';
  }

  function getReplySourceLabel(m, isTe) {
    if (m.provider === 'gemini') {
      return 'Gemini AI' + (m.cached ? (isTe ? ' (కాష్)' : ' (cached)') : '');
    }
    if (m.provider === 'openai') {
      return 'OpenAI' + (m.cached ? (isTe ? ' (కాష్)' : ' (cached)') : '');
    }
    return isTe ? 'రూల్-బేస్డ్ ఫాల్‌బ్యాక్ (లైవ్ AI కాదు)' : 'Rule-Based Fallback (not live AI)';
  }

  function buildFarmContextSafe() {
    try {
      return buildFarmContext();
    } catch (ctxErr) {
      console.warn('[Scan2Farm Assistant] Could not build full farm context:', ctxErr);
      return {};
    }
  }

  function buildFarmContext() {
    const s = window.Scan2Farm.state;
    const p = s.profile || {};
    const soil = window.Scan2Farm.getSoilById(p.soilId);
    const loc = window.Scan2Farm.locationSync.getSavedLocation();
    const season = window.Scan2Farm.seasonService.getCurrentSeason(loc);
    const weather = window.Scan2Farm.weatherService.getCurrent();
    const top3Res = window.Scan2Farm.cropEngine.recommendTop3({
      soilId: p.soilId,
      location: loc,
      seasonInfo: season,
      weather: weather,
      waterAvailability: p.waterAvailability
    });

    const cropsSummary = (top3Res.ready ? top3Res.top3 : []).map(function (it, idx) {
      const pf = window.Scan2Farm.profitService.calculate(it.crop.id, it.crop.unit);
      return {
        rank: idx + 1,
        crop: it.crop.name,
        soilCompatibility: it.soilCompat.en,
        weatherCompatibility: it.weatherCompat.en,
        seasonCompatibility: it.seasonCompat.en,
        duration: it.crop.durationDays,
        waterRequirement: it.crop.waterNeed,
        whySuitable: it.reasonsEn,
        mandiPricePerQuintalINR: pf.pricePerQuintal,
        mandiPriceSource: pf.priceSource || 'unavailable',
        mandiPriceDate: pf.priceDate || 'unavailable',
        farmerEnteredCostPerAcreINR: pf.costPerAcre,
        farmerEnteredYieldPerAcre: pf.yieldPerAcre,
        yieldUnit: it.crop.unit,
        estimatedGrossRevenuePerAcreINR: pf.grossRevenue,
        estimatedNetProfitPerAcreINR: pf.netProfit
      };
    });

    return {
      soilScanResult: soil
        ? { soilType: soil.name, soilId: soil.id, drainage: soil.drainage, waterRetention: soil.waterRetention, lastScanSource: s.lastScan ? s.lastScan.source : 'selected' }
        : 'Soil not yet scanned — ask farmer to run the Soil Scanner first.',
      registeredLocation: loc.raw || 'Not saved in profile',
      district: loc.district || 'Unknown',
      state: loc.state || 'Unknown',
      waterAvailability: p.waterAvailability || 'Not specified',
      labSoilMeasurements: (p.nitrogen || p.phosphorus || p.potassium || p.ph)
        ? { N: p.nitrogen || null, P: p.phosphorus || null, K: p.potassium || null, pH: p.ph || null }
        : 'Lab NPK/pH not provided',
      liveWeather: weather
        ? {
            source: weather.sourceLabelEn,
            resolvedLocation: weather.resolvedName,
            temperatureC: weather.temp,
            humidityPct: weather.humidity,
            currentRainMm: weather.rainfallMm,
            next7DaysRainMm: weather.weeklyRainMm,
            condition: weather.conditionEn
          }
        : 'Live weather currently unavailable',
      agriculturalSeason: {
        season: season.season,
        agroZone: season.zoneLabelEn,
        sowingWindow: season.sowingEn,
        regionalNote: season.noteEn
      },
      top3RecommendedCrops: cropsSummary
    };
  }

  function scrollChatBottom() {
    const el = document.getElementById('assistant-messages');
    if (el) el.scrollTop = el.scrollHeight;
  }

  window.Scan2Farm.views.assistant = {
    render: function () {
      const ic = window.Scan2Farm.icon;
      const t = window.Scan2Farm.t;
      const lang = window.Scan2Farm.state.lang === 'te' ? 'te' : 'en';
      const isTe = lang === 'te';

      const ctx = buildFarmContext();
      const soilTxt = typeof ctx.soilScanResult === 'object' ? ctx.soilScanResult.soilType : t('ctx_not_scanned');
      const weatherTxt = typeof ctx.liveWeather === 'object' ? (ctx.liveWeather.temperatureC + '°C, ' + ctx.liveWeather.humidityPct + '% RH') : t('ctx_weather_unavail');

      const suggestions = isTe
        ? [
            'నా నేలకు ఏ పంట ఉత్తమం మరియు ఎందుకు?',
            'నల్ల నేల ఆరోగ్యాన్ని ఎలా మెరుగుపరచాలి?',
            'ప్రస్తుత వాతావరణంలో నీటి తడి ఎలా పెట్టాలి?',
            'పంట తెగుళ్లు రాకుండా ఎలా నివారించాలి?',
            'సమతుల్య ఎరువుల యాజమాన్యం గురించి చెప్పండి.'
          ]
        : [
            'Which crop is best for my soil and why?',
            'How can I improve my soil health?',
            'How should I plan irrigation with current weather?',
            'How do I prevent plant diseases and pests?',
            'What fertilizers and nutrients should I use?'
          ];

      const chatBody = messages.length === 0
        ? '<div class="assistant-empty">' +
          '  <div class="feature-icon-box" style="margin:0 auto 12px;width:54px;height:54px">' + ic('sparkles', 24) + '</div>' +
          '  <h3 style="margin:0 0 6px;color:var(--primary-ink)">' + t('assistant_empty_title') + '</h3>' +
          '  <p class="text-sm text-muted" style="max-width:500px;margin:0 auto 16px">' + t('assistant_empty_sub') + '</p>' +
          '  <div class="assistant-chips">' +
          suggestions.map(function (q, i) {
            return '<button type="button" class="btn btn-soft btn-sm assistant-chip" data-suggest-idx="' + i + '" ' + (isSending ? 'disabled' : '') + '>' + esc(q) + '</button>';
          }).join('') +
          '  </div>' +
          '</div>'
        : messages.map(function (m, idx) {
            if (m.role === 'error') {
              return '<div class="notice-banner notice-amber" style="margin:8px 0">' + ic('alert', 18) + '<div>' + esc(m.text) + '</div></div>';
            }
            const isUser = m.role === 'user';
            const sourceMeta = !isUser
              ? '<span class="text-xs text-muted" style="margin-right:auto">' + esc(getReplySourceLabel(m, isTe)) + '</span>'
              : '';
            const fallbackHint = (!isUser && m.fallbackReason && m.fallbackUsed)
              ? '<div class="text-xs text-muted" style="margin-top:6px;opacity:0.85">' + esc(m.fallbackReason) + '</div>'
              : '';
            return '<div class="chat-row ' + (isUser ? 'is-user' : 'is-ai') + '">' +
              '  <div class="chat-bubble">' +
              '    <div class="chat-text">' + formatReplyHtml(m.text) + '</div>' +
              fallbackHint +
              (!isUser
                ? '<div class="chat-actions" style="align-items:center;gap:8px">' + sourceMeta + '<button type="button" class="btn btn-ghost btn-sm" style="padding:3px 8px;font-size:0.75rem" data-speak-msg="' + idx + '">' + ic('volume', 13) + ' ' + t('assistant_listen') + '</button></div>'
                : '') +
              '  </div>' +
              '</div>';
          }).join('') +
          (isSending
            ? '<div class="chat-row is-ai" role="status" aria-live="polite"><div class="chat-bubble"><div class="flex-row" style="gap:8px"><span class="s2f-spinner s2f-spinner-sm"></span><span class="text-sm text-muted">' + t('assistant_thinking') + '</span></div></div></div>'
            : '');

      const inlineErrorHtml = inlineError
        ? '<div class="notice-banner notice-amber" id="assistant-inline-error" style="margin:0 14px 10px;padding:8px 12px" role="alert">' +
          ic('alert', 16) + '<span class="text-sm">' + esc(inlineError) + '</span></div>'
        : '';

      const sendBtnInner = isSending
        ? '<span class="s2f-spinner s2f-spinner-sm" style="border-color:rgba(255,255,255,0.35);border-top-color:#fff"></span> ' + t('assistant_thinking')
        : ic('arrowRight', 17) + ' ' + t('assistant_send');

      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('sparkles', 13) + ' ' + t('assistant_eyebrow') + '</div>' +
        '    <h2 class="page-title">' + t('assistant_page_title') + '</h2>' +
        '    <p class="page-subtitle">' + t('assistant_page_sub') + '</p>' +
        '  </div>' +
        '  <div class="flex-row">' +
        '    <button type="button" class="btn btn-danger-soft btn-sm" id="assistant-stop-voice">' + ic('stop', 14) + ' ' + t('stop_speech') + '</button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="assistant-clear">' + ic('trash', 14) + ' ' + t('btn_clear') + '</button>' +
        '  </div>' +
        '</div>' +

        '<div class="card mb-18 assistant-context-bar">' +
        getModeBadgeHtml(isTe) +
        '  <span class="badge badge-mod">' + ic('layers', 12) + ' ' + esc(soilTxt) + '</span>' +
        '  <span class="badge badge-mod">' + ic('mapPin', 12) + ' ' + esc(ctx.registeredLocation) + '</span>' +
        '  <span class="badge badge-mod">' + ic('cloudRain', 12) + ' ' + esc(weatherTxt) + '</span>' +
        '  <span class="badge badge-high">' + ic('calendar', 12) + ' ' + esc(ctx.agriculturalSeason.season) + '</span>' +
        '</div>' +

        '<div class="card card-elevated assistant-shell">' +
        '  <div class="assistant-messages" id="assistant-messages">' + chatBody + '</div>' +
        inlineErrorHtml +
        '  <form class="assistant-composer" id="assistant-form" novalidate>' +
        '    <input id="assistant-input" class="form-control" type="text" maxlength="2000" value="' + esc(draftInput) + '" placeholder="' + esc(t('assistant_placeholder')) + '" ' + (isSending ? 'disabled' : '') + '>' +
        '    <button type="submit" id="assistant-send-btn" class="btn btn-primary" ' + (isSending ? 'disabled aria-busy="true"' : '') + '>' + sendBtnInner + '</button>' +
        '  </form>' +
        '</div>' +

        '<div class="notice-banner notice-blue mt-18">' +
        '  ' + ic('info', 18) +
        '  <div class="text-sm">' + t('assistant_note') + '</div>' +
        '</div>';
    },

    bind: function () {
      const form = document.getElementById('assistant-form');
      const input = document.getElementById('assistant-input');
      const isTe = window.Scan2Farm.state.lang === 'te';

      fetchAssistantStatus();
      scrollChatBottom();

      if (shouldRefocus && input && !isSending) {
        shouldRefocus = false;
        input.focus();
      }

      if (input) {
        input.addEventListener('input', function () {
          draftInput = input.value;
          if (inlineError && draftInput.trim()) {
            inlineError = '';
            const errEl = document.getElementById('assistant-inline-error');
            if (errEl) errEl.remove();
          }
        });
      }

      const sendQuestion = async function (question) {
        const text = String(question || '').trim();
        if (isSending) return;
        if (!text) {
          inlineError = isTe
            ? 'దయచేసి పంపే ముందు మీ వ్యవసాయ ప్రశ్నను టైప్ చేయండి.'
            : 'Please type a farming question before sending.';
          shouldRefocus = true;
          window.Scan2Farm.renderCurrentView();
          return;
        }

        // Detect Telugu Unicode characters automatically so assistant replies in the farmer's language
        const hasTeluguChars = /[\u0C00-\u0C7F]/.test(text);
        const replyLang = hasTeluguChars ? 'te' : (isTe ? 'te' : 'en');

        const history = messages
          .filter(function (m) { return m.role === 'user' || m.role === 'assistant'; })
          .slice(-8)
          .map(function (m) { return { role: m.role, text: m.text }; });

        inlineError = '';
        messages.push({ role: 'user', text: text });
        draftInput = '';
        isSending = true;
        window.Scan2Farm.renderCurrentView();

        const farmContext = buildFarmContextSafe();
        const apiUrl = getApiUrl('/api/assistant');

        try {
          const resp = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: text,
              lang: replyLang,
              history: history,
              context: farmContext
            })
          });
          const data = await resp.json().catch(function () { return null; });
          if (resp.ok && data && data.available && data.reply) {
            messages.push({
              role: 'assistant',
              text: data.reply,
              lang: data.lang || replyLang,
              provider: data.provider || 'fallback',
              aiConnected: Boolean(data.aiConnected),
              fallbackUsed: Boolean(data.fallbackUsed),
              fallbackReason: data.fallbackReason || '',
              cached: Boolean(data.cached)
            });
            // Keep mode badge accurate if API key status changed or fallback was triggered
            if (statusInfo && data.provider === 'fallback' && !data.aiConnected && statusInfo.aiConfigured && data.fallbackReason) {
              statusInfo = Object.assign({}, statusInfo, { lastFallbackReason: data.fallbackReason });
            }
          } else {
            const errMsg = (data && data.error)
              ? data.error
              : (resp.status === 404
                  ? 'Endpoint /api/assistant returned 404. Please stop the old Flask server and restart it with start.bat.'
                  : (window.Scan2Farm.t('assistant_unavailable_error') + ' (HTTP ' + resp.status + ')'));
            messages.push({ role: 'error', text: errMsg });
          }
        } catch (err) {
          console.error('[Scan2Farm Assistant] Request failed:', apiUrl, err);
          statusInfo = { available: false, aiConfigured: false, provider: 'offline', mode: 'offline' };
          const detail = (err && err.message) ? (' [' + err.message + ']') : '';
          messages.push({
            role: 'error',
            text: window.Scan2Farm.t('assistant_offline_error') + detail
          });
        } finally {
          isSending = false;
          shouldRefocus = true;
          if (window.Scan2Farm.state.route === 'assistant') {
            window.Scan2Farm.renderCurrentView();
          }
        }
      };

      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          sendQuestion(input ? input.value : draftInput);
        });
      }

      document.querySelectorAll('[data-suggest-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          sendQuestion(btn.textContent);
        });
      });

      document.querySelectorAll('[data-speak-msg]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const m = messages[Number(btn.dataset.speakMsg)];
          if (m && m.text) {
            const code = (m.lang === 'te' || /[\u0C00-\u0C7F]/.test(m.text)) ? 'te-IN' : 'en-IN';
            window.Scan2Farm.speechService.speak(m.text, code, btn);
          }
        });
      });

      const stopBtn = document.getElementById('assistant-stop-voice');
      if (stopBtn) stopBtn.addEventListener('click', function () { window.Scan2Farm.speechService.stop(); });

      const clearBtn = document.getElementById('assistant-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          messages = [];
          draftInput = '';
          inlineError = '';
          shouldRefocus = true;
          window.Scan2Farm.speechService.stop();
          window.Scan2Farm.renderCurrentView();
        });
      }
    }
  };
})();
