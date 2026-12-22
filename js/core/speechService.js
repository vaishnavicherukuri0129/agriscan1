/**
 * Scan2Farm AI - Reliable Telugu / English Web Speech Synthesis Service
 *
 * Fixes:
 * - Handles async Chrome/Edge voice loading (`voiceschanged` + retry)
 * - Avoids Chrome silent-drop bug when calling cancel() immediately before speak()
 * - Always explicitly sets `lang = 'te-IN'` for Telugu utterances
 * - Surfaces a clear visible error/warning when no Telugu (`te-IN`) voice is installed
 * - Provides live status callbacks so buttons and status banners stay in sync
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  let activeButtonId = null;
  let speakTimer = null;
  let statusCallback = null;
  let cachedVoices = [];

  function refreshVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length > 0) cachedVoices = list;
    return cachedVoices;
  }

  function findTeluguVoice(voices) {
    const list = voices || refreshVoices();
    return list.find(function (v) { return v.lang && v.lang.toLowerCase() === 'te-in'; })
      || list.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('te-in') === 0; })
      || list.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('te') === 0; })
      || list.find(function (v) { return v.name && v.name.toLowerCase().indexOf('telugu') !== -1; })
      || null;
  }

  function findEnglishVoice(voices) {
    const list = voices || refreshVoices();
    return list.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('en-in') === 0; })
      || list.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('en') === 0; })
      || list[0] || null;
  }

  function emitStatus(state, message) {
    if (typeof statusCallback === 'function') {
      statusCallback(state, message || '');
    }
  }

  function clearSpeakingClasses() {
    document.querySelectorAll('.is-speaking').forEach(function (el) {
      el.classList.remove('is-speaking');
    });
  }

  // Eagerly attach voiceschanged listener
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', function () {
        refreshVoices();
        emitStatus('voices_ready', '');
      });
    } else {
      window.speechSynthesis.onvoiceschanged = function () {
        refreshVoices();
        emitStatus('voices_ready', '');
      };
    }
  }

  window.Scan2Farm.speechService = {
    isSupported: function () {
      return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
    },

    getVoices: function () {
      return refreshVoices();
    },

    getTeluguVoice: function () {
      return findTeluguVoice(refreshVoices());
    },

    hasTeluguVoice: function () {
      return !!findTeluguVoice(refreshVoices());
    },

    setStatusListener: function (cb) {
      statusCallback = typeof cb === 'function' ? cb : null;
    },

    stop: function () {
      if (speakTimer) {
        clearTimeout(speakTimer);
        speakTimer = null;
      }
      if (this.isSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch (e) {
          // Ignore cancel errors
        }
      }
      activeButtonId = null;
      clearSpeakingClasses();
      emitStatus('stopped', 'Playback stopped.');
    },

    /**
     * Wait briefly for browser voices to finish loading before speaking.
     */
    ensureVoices: function () {
      const self = this;
      return new Promise(function (resolve) {
        const now = refreshVoices();
        if (now.length > 0 || !self.isSupported()) {
          resolve(now);
          return;
        }
        let done = false;
        const finish = function () {
          if (done) return;
          done = true;
          resolve(refreshVoices());
        };
        const timer = setTimeout(finish, 450);
        try {
          window.speechSynthesis.addEventListener('voiceschanged', function onV() {
            clearTimeout(timer);
            window.speechSynthesis.removeEventListener('voiceschanged', onV);
            finish();
          });
        } catch (e) {
          clearTimeout(timer);
          finish();
        }
      });
    },

    speak: function (text, langCode, btnEl) {
      const self = this;
      const cleanText = String(text || '').trim();

      if (!cleanText) {
        const msg = 'Please enter a Telugu message before clicking Read Aloud.';
        emitStatus('warning', msg);
        if (window.Scan2Farm.toast) window.Scan2Farm.toast(msg, 'warning');
        return false;
      }

      if (!this.isSupported()) {
        const msg = 'Your browser does not support Web Speech API text-to-speech. Please try Chrome, Edge, or Safari.';
        emitStatus('error', msg);
        if (window.Scan2Farm.toast) window.Scan2Farm.toast(msg, 'error');
        return false;
      }

      // Clicking the same active speaking button toggles Stop
      const btnKey = btnEl ? (btnEl.dataset.speakId || btnEl.id || ('btn_' + cleanText.slice(0, 12))) : null;
      if (btnEl && btnKey && activeButtonId === btnKey && window.speechSynthesis.speaking) {
        this.stop();
        return false;
      }

      const targetLang = langCode || 'te-IN';
      const isTelugu = targetLang.toLowerCase().indexOf('te') === 0;
      const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;

      // Clear previous state cleanly
      if (speakTimer) {
        clearTimeout(speakTimer);
        speakTimer = null;
      }
      clearSpeakingClasses();
      if (wasBusy) {
        try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      }
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch (e) { /* ignore */ }

      const runSpeak = async function () {
        let voices = refreshVoices();
        if (voices.length === 0) {
          voices = await self.ensureVoices();
        }
        const voice = isTelugu ? findTeluguVoice(voices) : findEnglishVoice(voices);

        // Explicitly warn when no Telugu voice is installed — never silently fail
        if (isTelugu && !voice) {
          const warnMsg = 'No Telugu (te-IN) voice is available on this device/browser. Please install the Telugu speech language pack in your OS settings (Windows: Settings → Time & Language → Speech) or use a browser with Telugu voices enabled. Attempting playback with lang="te-IN"...';
          emitStatus('no_telugu_voice', warnMsg);
          if (window.Scan2Farm.toast) {
            window.Scan2Farm.toast('No Telugu (te-IN) voice found on this device. See instructions on the Telugu Assistant page.', 'warning');
          }
        }

        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.lang = isTelugu ? 'te-IN' : (voice ? voice.lang : targetLang);
        if (voice) {
          utter.voice = voice;
        }
        utter.rate = (window.Scan2Farm.state && Number(window.Scan2Farm.state.speechRate)) || 0.92;
        utter.pitch = 1.0;
        utter.volume = 1.0;

        if (btnEl) {
          activeButtonId = btnKey || ('btn_' + Date.now());
          btnEl.dataset.speakId = activeButtonId;
          btnEl.classList.add('is-speaking');
        }

        utter.onstart = function () {
          if (voice) {
            emitStatus('speaking', 'Speaking in Telugu (' + voice.name + ')...');
          } else if (isTelugu) {
            emitStatus('no_telugu_voice', 'Requested te-IN playback, but no Telugu voice is installed on this device. Install a Telugu voice pack for clear pronunciation.');
          } else {
            emitStatus('speaking', 'Speaking...');
          }
        };

        utter.onend = function () {
          activeButtonId = null;
          clearSpeakingClasses();
          emitStatus('idle', 'Finished speaking.');
        };

        utter.onerror = function (ev) {
          activeButtonId = null;
          clearSpeakingClasses();
          const code = ev && ev.error ? ev.error : 'unknown';
          if (code === 'canceled' || code === 'interrupted') {
            emitStatus('stopped', 'Playback stopped.');
            return;
          }
          const errMsg = isTelugu && !voice
            ? 'Could not play Telugu audio because no Telugu (te-IN) voice is installed on this device/browser (' + code + ').'
            : 'Speech playback error (' + code + '). Please check your device audio and browser permissions.';
          emitStatus('error', errMsg);
          if (window.Scan2Farm.toast) window.Scan2Farm.toast(errMsg, 'error');
        };

        try {
          window.speechSynthesis.speak(utter);
          if (voice) {
            emitStatus('speaking', 'Speaking in Telugu (' + voice.name + ')...');
          }
        } catch (err) {
          activeButtonId = null;
          clearSpeakingClasses();
          const msg = 'Unable to start speech playback: ' + (err.message || err);
          emitStatus('error', msg);
          if (window.Scan2Farm.toast) window.Scan2Farm.toast(msg, 'error');
        }
      };

      // Small delay after cancel() prevents Chromium/Edge from dropping the new utterance
      speakTimer = setTimeout(runSpeak, wasBusy ? 80 : 10);
      return true;
    },

    buildRecommendationSummaryTe: function () {
      if (!window.Scan2Farm.cropEngine || !window.Scan2Farm.cropEngine.isAvailable()) {
        return 'మీ నేలకు సరిపోయే పంటలను ఇక్కడ చూడవచ్చు. ప్రస్తుతానికి ధృవీకరించిన వ్యవసాయ డేటాసెట్ లేదా శిక్షణ పొందిన AI మోడల్ కనెక్ట్ చేయబడలేదు.';
      }
      return 'మీ నేలకు సరిపోయే పంటలను ఇక్కడ చూడవచ్చు. ఖచ్చితమైన ఫలితాల కోసం సమీప మట్టి పరీక్ష కేంద్రంలో పరీక్ష చేయించండి.';
    }
  };
})();
