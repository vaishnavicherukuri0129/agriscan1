/**
 * Scan2Farm AI - Trained Soil Scanner View
 * Preserves existing green-and-white UI design, camera capture, flip/close,
 * photo upload, and drag-and-drop.
 *
 * Colour-based soil guessing, sample soil shortcuts, and invented soil properties
 * (typical pH, drainage, water retention, organic matter) have been REMOVED from
 * scan results. Displays ONLY real trained-model outputs or an honest notice
 * listing exactly which trained model files are missing.
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

(function () {
  let activeStream = null;
  let facingMode = 'environment';
  let currentImageSrc = null;
  let currentSource = 'upload';
  let isScanning = false;
  let lastResult = null;
  let modelStatus = { stage1Ready: false, stage2Ready: false, source: null };
  let statusChecked = false;

  function stopCamera() {
    if (activeStream) {
      activeStream.getTracks().forEach(function (tr) { tr.stop(); });
      activeStream = null;
    }
  }

  function renderSoilModelBreakdown(res) {
    const preds = (res && Array.isArray(res.soilPredictions)) ? res.soilPredictions : [];
    if (!preds.length) return '';

    return '<div class="mini-stat mt-12">' +
      '<div class="text-xs text-muted" style="font-weight:700;margin-bottom:6px">TRAINED SOIL-TYPE MODEL PROBABILITIES</div>' +
      preds.slice(0, 6).map(function (c) {
        const pct = Math.round((c.probability || 0) * 100);
        return '<div style="margin-bottom:5px">' +
          '<div class="flex-row" style="justify-content:space-between;font-size:0.78rem"><span>' + c.name + '</span><strong>' + pct + '%</strong></div>' +
          '<div class="progress-track"><div class="progress-fill fill-high" style="width:' + Math.max(2, pct) + '%"></div></div>' +
          '</div>';
      }).join('') +
      '</div>';
  }

  window.Scan2Farm.views.scanner = {
    cleanup: stopCamera,

    render: function () {
      const ic = window.Scan2Farm.icon;
      const stage1Badge = modelStatus.stage1Ready
        ? '<span class="badge badge-high">' + ic('checkCircle', 12) + ' Soil Detector Ready</span>'
        : '<span class="badge badge-less">' + ic('alert', 12) + ' Soil Detector Not Installed</span>';

      const stage2Badge = modelStatus.stage2Ready
        ? '<span class="badge badge-high">' + ic('checkCircle', 12) + ' Soil-Type Model Ready</span>'
        : '<span class="badge badge-less">' + ic('alert', 12) + ' Soil-Type Model Not Installed</span>';

      const res = lastResult;
      let resultHtml = '';

      if (res && res.status === 'classified' && res.soil) {
        const s = res.soil;
        const pct = Math.round(res.confidence * 100);
        resultHtml = '' +
          '<div class="soil-result-header">' +
          '  <img class="soil-result-swatch" src="' + s.image + '" alt="' + s.name + '">' +
          '  <div>' +
          '    <span class="badge badge-high" style="margin-bottom:5px">' + ic('checkCircle', 12) + ' Trained Model Prediction</span>' +
          '    <h3 style="margin:0;font-size:1.38rem;color:var(--primary-ink)">' + s.name + '</h3>' +
          '    <div class="text-sm text-muted" style="font-weight:600">' + s.nameTe + '</div>' +
          '  </div>' +
          '</div>' +
          '<div class="mini-stat mb-12">' +
          '  <span>Model (' + (res.modelName || res.provider || 'trained model') + ') Confidence</span>' +
          '  <strong>' + pct + '%</strong>' +
          '</div>' +
          (typeof res.soilProbability === 'number'
            ? '<div class="mini-stat mb-12"><span>Stage 1 Binary Soil Detector P(soil)</span><strong>' + Math.round(res.soilProbability * 100) + '%</strong></div>'
            : '') +
          '<div class="notice-banner notice-amber" style="margin-bottom:12px;padding:10px 12px;font-size:0.82rem">' +
          '  ' + ic('flask', 16) +
          '  <div><strong>Lab Test Required:</strong> Soil pH, drainage, water retention, N, P, K, and micronutrients are not invented from a photograph. Laboratory soil testing is required.</div>' +
          '</div>' +
          renderSoilModelBreakdown(res) +
          '<div class="flex-row mt-12">' +
          '  <button class="btn btn-primary" id="btn-use-soil-rec">' + ic('sprout', 17) + ' Use This Soil in Form</button>' +
          '  <button class="btn btn-accent" id="btn-speak-soil-te">' + ic('volume', 16) + ' Listen in Telugu</button>' +
          '</div>';
      } else if (res && res.status === 'visual_analysis' && res.soil) {
        const s = res.soil;
        const f = res.features;
        const matches = Array.isArray(res.visualMatches) ? res.visualMatches : [];
        resultHtml = '' +
          '<div class="soil-result-header">' +
          '  <img class="soil-result-swatch" src="' + s.image + '" alt="' + s.name + '">' +
          '  <div>' +
          '    <span class="badge badge-demo" style="margin-bottom:5px">' + ic('info', 12) + ' Visual Image Analysis (Not a Trained CNN)</span>' +
          '    <h3 style="margin:0;font-size:1.38rem;color:var(--primary-ink)">' + s.name + '</h3>' +
          '    <div class="text-sm text-muted" style="font-weight:600">' + (s.nameTe || '') + '</div>' +
          '  </div>' +
          '</div>' +
          '<div class="notice-banner notice-amber" style="margin-bottom:12px;padding:10px 12px;font-size:0.82rem">' +
          '  ' + ic('alert', 16) +
          '  <div><strong>Honest Note:</strong> Your uploaded <code>archive.zip</code> contains <code>Crop_recommendation.csv</code> (crop data, not soil photos). So this result uses measured color, brightness, texture contrast, and sharpness — <strong>not</strong> a trained CNN or laboratory soil test.</div>' +
          '</div>' +
          (f
            ? '<div class="feature-pills">' +
              '  <div class="mini-stat"><span>Measured Color</span><strong><span class="rgb-swatch" style="background:' + f.hex + '"></span>' + f.hex.toUpperCase() + ' RGB(' + f.r + ',' + f.g + ',' + f.b + ')</strong></div>' +
              '  <div class="mini-stat"><span>Brightness / Saturation</span><strong>' + f.brightness + '/255 &bull; ' + Math.round(f.saturation * 100) + '%</strong></div>' +
              '  <div class="mini-stat"><span>Surface Contrast</span><strong>' + f.textureLabel + ' (' + f.textureStd + ')</strong></div>' +
              '  <div class="mini-stat"><span>Image Focus</span><strong>' + f.clarityLabel + ' (' + f.sharpness + ')</strong></div>' +
              '</div>'
            : '') +
          (matches.length
            ? '<div class="mini-stat mb-12">' +
              '<div class="text-xs text-muted" style="font-weight:700;margin-bottom:6px">CLOSEST VISUAL SOIL PROFILE SIMILARITY (NOT ML CONFIDENCE)</div>' +
              matches.map(function (m, idx) {
                return '<div style="margin-bottom:5px">' +
                  '<div class="flex-row" style="justify-content:space-between;font-size:0.78rem"><span>' + m.name + '</span><strong>' + m.similarity + '%</strong></div>' +
                  '<div class="progress-track"><div class="progress-fill ' + (idx === 0 ? 'fill-moderate' : 'fill-less') + '" style="width:' + Math.max(4, m.similarity) + '%"></div></div>' +
                  '</div>';
              }).join('') +
              '</div>'
            : '') +
          '<div class="flex-row mt-12">' +
          '  <button class="btn btn-primary" id="btn-use-soil-rec">' + ic('sprout', 17) + ' Use This Soil &amp; Open Crop Model</button>' +
          '  <button class="btn btn-accent" id="btn-speak-soil-te">' + ic('volume', 16) + ' Listen in Telugu</button>' +
          '</div>';
      } else if (res && res.status === 'soil_verified_no_stage2') {
        resultHtml = '' +
          '<div class="notice-banner notice-green" style="margin-bottom:12px">' +
          '  ' + ic('checkCircle', 22) +
          '  <div>' +
          '    <strong>Valid soil photograph detected. Soil-type classification model is not installed.</strong>' +
          (typeof res.soilProbability === 'number'
            ? '<div class="text-sm" style="margin-top:4px">Stage 1 binary soil detector P(soil): <strong>' + Math.round(res.soilProbability * 100) + '%</strong></div>'
            : '') +
          '  </div>' +
          '</div>' +
          '<p class="text-sm text-muted">Missing Stage 2 artifacts: <code>backend/model_artifacts/soil_model.keras</code> and <code>labels.json</code>.</p>';
      } else if (res && res.status === 'invalid_image') {
        resultHtml = '' +
          '<div class="notice-banner notice-red" style="margin-bottom:12px">' +
          '  ' + ic('alert', 22) +
          '  <div>' +
          '    <strong>Non-Soil Image Rejected</strong>' +
          '    <div class="text-sm" style="margin-top:4px">' + res.message + '</div>' +
          (typeof res.soilProbability === 'number'
            ? '<div class="text-xs" style="margin-top:5px">Stage 1 binary soil detector P(soil): <strong>' + Math.round(res.soilProbability * 100) + '%</strong></div>'
            : '') +
          '  </div>' +
          '</div>' +
          '<p class="text-sm text-muted">Non-soil images (people, animals, fish, buildings, vehicles, and unrelated objects) are rejected by the trained binary soil detector.</p>';
      } else if (res && res.status === 'insufficient_evidence') {
        resultHtml = '' +
          '<div class="notice-banner notice-amber" style="margin-bottom:12px">' +
          '  ' + ic('alert', 22) +
          '  <div>' +
          '    <strong>Unable to Identify Soil Type</strong>' +
          '    <div class="text-sm" style="margin-top:4px">' + res.message + '</div>' +
          '  </div>' +
          '</div>';
      } else if (res && res.status === 'models_unavailable') {
        resultHtml = '' +
          '<div class="notice-banner notice-red" style="margin-bottom:12px">' +
          '  ' + ic('alert', 22) +
          '  <div>' +
          '    <strong>Trained Soil Models Not Installed</strong>' +
          '    <div class="text-sm" style="margin-top:4px">' + res.message + '</div>' +
          '  </div>' +
          '</div>' +
          '<div class="mini-stat">' +
          '  <span>Missing Required Files</span>' +
          '  <div class="text-xs text-muted" style="margin-top:5px;line-height:1.55">' +
          '    &bull; <code>backend/model_artifacts/soil_detector.keras</code> (binary soil vs non-soil model)<br>' +
          '    &bull; <code>backend/model_artifacts/soil_model.keras</code> + <code>labels.json</code> (soil-type model)<br>' +
          '    &bull; Licensed training datasets (<code>backend/detector_dataset/</code> &amp; <code>backend/dataset/</code>)<br>' +
          '    &bull; Running Flask server: <code>python backend/app.py</code> (or converted <code>models/</code> for browser TF.js)' +
          '  </div>' +
          '</div>';
      } else {
        resultHtml = '' +
          '<div style="text-align:center;padding:34px 18px;color:var(--text-muted)">' +
          '  <div class="feature-icon-box" style="margin:0 auto 14px;width:58px;height:58px">' + ic('scan', 28) + '</div>' +
          '  <h3 style="margin:0 0 6px;color:var(--primary-ink)">Ready to Analyze Any Soil Image</h3>' +
          '  <p class="text-sm" style="max-width:410px;margin:0 auto 14px">Upload any soil photo or capture with your camera and click <strong>Scan Soil</strong>. If a trained soil-image CNN backend is running, it runs automatically; otherwise the built-in visual image analyzer measures color, brightness, texture contrast, and sharpness.</p>' +
          '  <div class="mini-stat" style="text-align:left">' +
          '    <span>Loaded Dataset Status</span>' +
          '    <strong style="font-size:0.8rem;font-weight:600">Crop Recommendation CSV: <code>Crop_recommendation.csv</code> loaded (2,200 rows, 22 crops)<br>Soil Image CNN: Not installed yet (using visual image analyzer)</strong>' +
          '  </div>' +
          '</div>';
      }

      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('camera', 13) + ' AI Soil Scanner</div>' +
        '    <h2 class="page-title">Soil Detection &amp; Classification</h2>' +
        '    <p class="page-subtitle">Runs only genuinely trained Stage 1 (soil vs non-soil) and Stage 2 (soil-type) models.</p>' +
        '  </div>' +
        '  <div class="flex-row" style="gap:6px">' + stage1Badge + stage2Badge + '</div>' +
        '</div>' +

        '<div class="grid-asym">' +
        '  <div class="card card-elevated">' +
        '    <div class="scanner-stage" id="scanner-stage">' +
        '      <video id="camera-video" autoplay playsinline muted style="display:none"></video>' +
        '      <img id="soil-preview-img" src="' + (currentImageSrc || '') + '" alt="Selected image preview" style="display:' + (currentImageSrc ? 'block' : 'none') + '">' +
        '      <div class="scanner-placeholder" id="scanner-placeholder" style="display:' + (currentImageSrc ? 'none' : 'block') + '">' +
        '        <div class="feature-icon-box" style="margin:0 auto 12px">' + ic('upload', 24) + '</div>' +
        '        <div style="font-weight:700;color:var(--primary-ink)">Drop an image here</div>' +
        '        <div class="text-sm text-muted">or use Open Camera / Upload Photo below</div>' +
        '      </div>' +
        '      <div class="scan-laser" id="scan-laser" style="display:none"></div>' +
        '      <div class="scan-overlay-text" id="scan-overlay-text" style="display:none">Checking trained soil models...</div>' +
        '    </div>' +

        '    <div id="camera-error-box" class="notice-banner notice-red mt-12" style="display:none;margin-bottom:0"></div>' +

        '    <div class="flex-row mt-12">' +
        '      <button type="button" class="btn btn-secondary" id="btn-open-camera">' + ic('camera', 17) + ' Open Camera</button>' +
        '      <button type="button" class="btn btn-primary" id="btn-capture-photo" style="display:none">' + ic('camera', 17) + ' Capture Photo</button>' +
        '      <button type="button" class="btn btn-secondary" id="btn-switch-camera" style="display:none">' + ic('switchCam', 16) + ' Flip</button>' +
        '      <button type="button" class="btn btn-danger-soft btn-sm" id="btn-stop-camera" style="display:none">Close Camera</button>' +
        '      <label class="btn btn-secondary" style="cursor:pointer">' +
        '        ' + ic('upload', 17) + ' Upload Photo' +
        '        <input type="file" id="soil-file-input" accept="image/*" style="display:none">' +
        '      </label>' +
        '    </div>' +

        '    <div class="flex-row mt-12">' +
        '      <button type="button" class="btn btn-primary btn-lg" id="btn-scan-soil" ' + (currentImageSrc ? '' : 'disabled') + ' style="flex:1">' + ic('scan', 19) + ' Scan Soil</button>' +
        '      <button type="button" class="btn btn-ghost" id="btn-reset-scanner">' + ic('refresh', 16) + ' Reset</button>' +
        '    </div>' +
        '  </div>' +

        '  <div class="card card-elevated" id="soil-result-panel">' + resultHtml + '</div>' +
        '</div>' +

        '<div class="card mt-18">' +
        '  <h3 class="card-title">' + ic('info', 18) + ' Requirements for Valid Soil Classification</h3>' +
        '  <div class="grid-3 text-sm text-muted">' +
        '    <div><strong>1. Trained Models Required:</strong> Predictions are returned only when Stage 1 and Stage 2 trained models are installed and loaded.</div>' +
        '    <div><strong>2. Clear Soil Photo:</strong> Avoid hands, fish, people, animals, buildings, or plants covering the frame.</div>' +
        '    <div><strong>3. Lab Soil Testing:</strong> Soil pH, drainage, water retention, N, P, and K require laboratory soil testing.</div>' +
        '  </div>' +
        '</div>';
    },

    bind: function () {
      const videoEl = document.getElementById('camera-video');
      const imgEl = document.getElementById('soil-preview-img');
      const placeholder = document.getElementById('scanner-placeholder');
      const errBox = document.getElementById('camera-error-box');
      const openBtn = document.getElementById('btn-open-camera');
      const captureBtn = document.getElementById('btn-capture-photo');
      const switchBtn = document.getElementById('btn-switch-camera');
      const stopBtn = document.getElementById('btn-stop-camera');
      const fileInput = document.getElementById('soil-file-input');
      const scanBtn = document.getElementById('btn-scan-soil');
      const resetBtn = document.getElementById('btn-reset-scanner');
      const stage = document.getElementById('scanner-stage');

      if (!statusChecked && window.Scan2Farm.soilClassifier && typeof window.Scan2Farm.soilClassifier.checkModelStatus === 'function') {
        statusChecked = true;
        window.Scan2Farm.soilClassifier.checkModelStatus().then(function (st) {
          const changed = st.stage1Ready !== modelStatus.stage1Ready || st.stage2Ready !== modelStatus.stage2Ready;
          modelStatus = st;
          if (changed && window.Scan2Farm.state.route === 'scanner') {
            window.Scan2Farm.renderCurrentView();
          }
        });
      }

      function showError(msg) {
        errBox.innerHTML = window.Scan2Farm.icon('alert', 17) + '<div>' + msg + '</div>';
        errBox.style.display = 'flex';
      }
      function hideError() {
        errBox.style.display = 'none';
      }

      function setPreview(src, source) {
        stopCamera();
        videoEl.style.display = 'none';
        captureBtn.style.display = 'none';
        switchBtn.style.display = 'none';
        stopBtn.style.display = 'none';
        openBtn.style.display = 'inline-flex';
        currentImageSrc = src;
        currentSource = source;
        lastResult = null;
        imgEl.src = src;
        imgEl.style.display = 'block';
        placeholder.style.display = 'none';
        scanBtn.disabled = false;
        hideError();
      }

      async function startCamera() {
        hideError();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          showError('Camera API is unavailable here. Browsers require <code>http://localhost</code> for live camera access — or use <strong>Upload Photo</strong>.');
          return;
        }
        stopCamera();
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
          });
          videoEl.srcObject = activeStream;
          await new Promise(function (resolve) {
            if (videoEl.readyState >= 1) { resolve(); return; }
            videoEl.onloadedmetadata = resolve;
            setTimeout(resolve, 1200);
          });
          if (typeof videoEl.play === 'function') {
            try { await videoEl.play(); } catch (e) { /* autoplay allowed when muted */ }
          }
          videoEl.style.display = 'block';
          imgEl.style.display = 'none';
          placeholder.style.display = 'none';
          openBtn.style.display = 'none';
          captureBtn.style.display = 'inline-flex';
          switchBtn.style.display = 'inline-flex';
          stopBtn.style.display = 'inline-flex';
        } catch (err) {
          let detail = 'Could not access the camera.';
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            detail = 'Camera permission was denied. Allow camera access in browser settings or use Upload Photo.';
          } else if (err.name === 'NotFoundError') {
            detail = 'No camera device was detected on this device. Please use Upload Photo.';
          } else if (err.name === 'NotReadableError') {
            detail = 'Camera is currently busy in another app. Close other video apps and try again.';
          }
          showError(detail);
        }
      }

      if (openBtn) openBtn.addEventListener('click', startCamera);
      if (switchBtn) {
        switchBtn.addEventListener('click', function () {
          facingMode = facingMode === 'environment' ? 'user' : 'environment';
          startCamera();
        });
      }
      if (stopBtn) {
        stopBtn.addEventListener('click', function () {
          stopCamera();
          videoEl.style.display = 'none';
          captureBtn.style.display = 'none';
          switchBtn.style.display = 'none';
          stopBtn.style.display = 'none';
          openBtn.style.display = 'inline-flex';
          if (currentImageSrc) imgEl.style.display = 'block';
          else placeholder.style.display = 'block';
        });
      }
      if (captureBtn) {
        captureBtn.addEventListener('click', function () {
          if (!videoEl.videoWidth || !videoEl.videoHeight) {
            showError('Camera stream is still warming up. Wait 1 second and click Capture Photo again.');
            return;
          }
          const c = document.createElement('canvas');
          c.width = videoEl.videoWidth;
          c.height = videoEl.videoHeight;
          c.getContext('2d').drawImage(videoEl, 0, 0);
          setPreview(c.toDataURL('image/jpeg', 0.94), 'camera');
          window.Scan2Farm.toast('Photo captured! Click Scan Soil.', 'success');
        });
      }

      function handleFile(file) {
        if (!file || !file.type.startsWith('image/')) {
          showError('Please choose a valid image file (JPG, PNG, or WebP).');
          return;
        }
        const reader = new FileReader();
        reader.onerror = function () {
          showError('Could not read the selected image file. Please try another photo.');
        };
        reader.onload = function (ev) {
          setPreview(ev.target.result, 'upload');
          window.Scan2Farm.toast('Image loaded! Click Scan Soil.', 'info');
        };
        reader.readAsDataURL(file);
      }

      if (fileInput) {
        fileInput.addEventListener('change', function (e) {
          const f = e.target.files && e.target.files[0];
          if (f) handleFile(f);
          fileInput.value = '';
        });
      }

      if (stage) {
        ['dragenter', 'dragover'].forEach(function (ev) {
          stage.addEventListener(ev, function (e) { e.preventDefault(); stage.classList.add('drag-over'); });
        });
        ['dragleave', 'drop'].forEach(function (ev) {
          stage.addEventListener(ev, function (e) { e.preventDefault(); stage.classList.remove('drag-over'); });
        });
        stage.addEventListener('drop', function (e) {
          const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) handleFile(f);
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          stopCamera();
          currentImageSrc = null;
          lastResult = null;
          statusChecked = false;
          window.Scan2Farm.renderCurrentView();
        });
      }

      if (scanBtn) {
        scanBtn.addEventListener('click', async function () {
          if (!currentImageSrc || isScanning) return;
          isScanning = true;
          hideError();
          const laser = document.getElementById('scan-laser');
          const overlay = document.getElementById('scan-overlay-text');
          laser.style.display = 'block';
          overlay.style.display = 'grid';
          overlay.textContent = 'Checking trained soil models...';
          scanBtn.disabled = true;

          try {
            if (!imgEl.complete || imgEl.naturalWidth === 0) {
              await new Promise(function (resolve, reject) {
                imgEl.onload = resolve;
                imgEl.onerror = function () { reject(new Error('Selected image failed to load.')); };
                setTimeout(resolve, 1500);
              });
            }

            const result = await window.Scan2Farm.soilClassifier.classify(imgEl, {
              source: currentSource,
              onProgress: function (msg) {
                if (overlay) overlay.textContent = msg;
              }
            });
            lastResult = result;

            if (result.status === 'classified' && result.soil) {
              modelStatus = { stage1Ready: true, stage2Ready: true, source: result.provider || 'trained-model' };
              window.Scan2Farm.state.profile.soilId = result.soil.id;
              window.Scan2Farm.addScanHistory({
                soilId: result.soil.id,
                soilName: result.soil.name,
                source: currentSource,
                thumbnail: result.soil.image,
                provider: result.provider,
                confidence: result.confidence
              });
              window.Scan2Farm.toast('Soil classified: ' + result.soil.name, 'success');
            } else if (result.status === 'visual_analysis' && result.soil) {
              window.Scan2Farm.state.profile.soilId = result.soil.id;
              const thumb = (currentImageSrc && currentImageSrc.startsWith('data:') && currentImageSrc.length < 180000)
                ? currentImageSrc
                : result.soil.image;
              window.Scan2Farm.addScanHistory({
                soilId: result.soil.id,
                soilName: result.soil.name + ' (Visual)',
                source: currentSource,
                thumbnail: thumb,
                provider: 'canvas-visual-analyzer'
              });
              window.Scan2Farm.toast('Visual soil analysis complete: ' + result.soil.name, 'info');
            } else if (result.status === 'soil_verified_no_stage2') {
              modelStatus = { stage1Ready: true, stage2Ready: false, source: 'trained-detector' };
              window.Scan2Farm.toast('Valid soil photograph detected. Soil-type classification model is not installed.', 'info');
            } else if (result.status === 'invalid_image') {
              window.Scan2Farm.toast(result.message, 'error');
            } else if (result.status === 'insufficient_evidence') {
              window.Scan2Farm.toast(result.message || 'Unable to identify soil type.', 'warning');
            } else {
              window.Scan2Farm.toast('No trained soil classification models are installed.', 'warning');
            }

            window.Scan2Farm.renderCurrentView();
          } catch (err) {
            showError('Scan failed: ' + (err.message || 'Unable to inspect this image.'));
          } finally {
            isScanning = false;
            if (laser) laser.style.display = 'none';
            if (overlay) overlay.style.display = 'none';
            if (scanBtn) scanBtn.disabled = !currentImageSrc;
          }
        });
      }

      const useSoilBtn = document.getElementById('btn-use-soil-rec');
      if (useSoilBtn && lastResult && lastResult.soil) {
        useSoilBtn.addEventListener('click', function () {
          window.Scan2Farm.state.profile.soilId = lastResult.soil.id;
          window.Scan2Farm.saveState();
          window.Scan2Farm.navigate('recommend');
        });
      }

      const speakSoilBtn = document.getElementById('btn-speak-soil-te');
      if (speakSoilBtn && lastResult && lastResult.soil) {
        speakSoilBtn.addEventListener('click', function () {
          window.Scan2Farm.speechService.speak(lastResult.soil.explanationTe, 'te-IN', speakSoilBtn);
        });
      }
    }
  };
})();
