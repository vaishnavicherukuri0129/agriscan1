"""
Scan2Farm AI - Unified Backend & Static Frontend Server

Serves the existing Scan2Farm AI frontend over http://localhost:5000 (enabling
live browser camera access + same-origin API calls with zero file:// issues)
AND provides strictly honest, trained-model-backed endpoints:

  GET  /health     - Reports real load status of Stage 1, Stage 2, and crop models
  POST /detect     - Stage 1 binary soil vs non-soil detector (soil_detector.keras)
  POST /predict    - Full two-stage soil pipeline (soil_detector -> soil_model)
  POST /recommend  - Validated crop recommendation (crop_model.joblib) requiring
                     lab-measured N, P, K, pH plus temperature, humidity, rainfall

Never fabricates soil classifications, confidence scores, lab measurements,
or crop recommendations when model artifacts are missing.
"""

import io
import json
import os
from pathlib import Path

import numpy as np
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from PIL import Image, ImageOps

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = Path(os.environ.get("SOIL_MODEL_DIR", Path(__file__).parent / "model_artifacts"))

DETECTOR_PATH = ARTIFACTS_DIR / "soil_detector.keras"
DETECTOR_META_PATH = ARTIFACTS_DIR / "soil_detector_meta.json"
TYPE_MODEL_PATH = ARTIFACTS_DIR / "soil_model.keras"
TYPE_LABELS_PATH = ARTIFACTS_DIR / "labels.json"
TYPE_META_PATH = ARTIFACTS_DIR / "soil_model_meta.json"
CROP_MODEL_PATH = ARTIFACTS_DIR / "crop_model.joblib"
CROP_META_PATH = ARTIFACTS_DIR / "crop_model_meta.json"

DEFAULT_SOIL_THRESHOLD = float(os.environ.get("SOIL_THRESHOLD", "0.65"))
DEFAULT_NON_SOIL_THRESHOLD = float(os.environ.get("NON_SOIL_THRESHOLD", "0.35"))
DEFAULT_TYPE_MIN_CONF = float(os.environ.get("SOIL_MIN_CONFIDENCE", "0.65"))

app = Flask(__name__, static_folder=str(PROJECT_ROOT), static_url_path="")
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0
# Same-origin requests served by Flask need no CORS headers.
# Allow CORS only for local cross-origin development (e.g. file:// or Live Server).
CORS(app, resources={
    r"/api/*": {"origins": ["http://127.0.0.1:5000", "http://localhost:5000", "http://127.0.0.1:5500", "http://localhost:5500", "null"]},
    r"/detect": {"origins": ["http://127.0.0.1:5000", "http://localhost:5000", "http://127.0.0.1:5500", "http://localhost:5500", "null"]},
    r"/predict": {"origins": ["http://127.0.0.1:5000", "http://localhost:5000", "http://127.0.0.1:5500", "http://localhost:5500", "null"]},
    r"/recommend": {"origins": ["http://127.0.0.1:5000", "http://localhost:5000", "http://127.0.0.1:5500", "http://localhost:5500", "null"]},
    r"/health": {"origins": ["http://127.0.0.1:5000", "http://localhost:5000", "http://127.0.0.1:5500", "http://localhost:5500", "null"]},
})

detector_model = None
detector_meta = {}
detector_error = None

type_model = None
type_labels = []
type_meta = {}
type_error = None

crop_model = None
crop_meta = {}
crop_error = None


def _load_models():
    global detector_model, detector_meta, detector_error
    global type_model, type_labels, type_meta, type_error
    global crop_model, crop_meta, crop_error

    # Stage 1: Binary soil vs non-soil detector
    if DETECTOR_PATH.exists():
        try:
            import tensorflow as tf

            detector_model = tf.keras.models.load_model(DETECTOR_PATH)
            detector_meta = (
                json.loads(DETECTOR_META_PATH.read_text(encoding="utf-8"))
                if DETECTOR_META_PATH.exists()
                else {}
            )
            detector_error = None
        except Exception as exc:
            detector_model = None
            detector_error = f"Failed to load Stage 1 soil detector: {exc}"
    else:
        detector_error = f"Missing Stage 1 binary soil detector: {DETECTOR_PATH}"

    # Stage 2: Multi-class soil-type classifier
    if TYPE_MODEL_PATH.exists() and TYPE_LABELS_PATH.exists():
        try:
            import tensorflow as tf

            type_labels = json.loads(TYPE_LABELS_PATH.read_text(encoding="utf-8"))
            type_model = tf.keras.models.load_model(TYPE_MODEL_PATH)
            type_meta = (
                json.loads(TYPE_META_PATH.read_text(encoding="utf-8"))
                if TYPE_META_PATH.exists()
                else {}
            )
            type_error = None
        except Exception as exc:
            type_model = None
            type_labels = []
            type_error = f"Failed to load Stage 2 soil-type model: {exc}"
    else:
        type_error = f"Missing Stage 2 soil-type model artifacts ({TYPE_MODEL_PATH} and {TYPE_LABELS_PATH})."

    # Crop recommendation model
    if CROP_MODEL_PATH.exists() and CROP_META_PATH.exists():
        try:
            import joblib

            crop_model = joblib.load(CROP_MODEL_PATH)
            crop_meta = json.loads(CROP_META_PATH.read_text(encoding="utf-8"))
            crop_error = None
        except Exception as exc:
            crop_model = None
            crop_meta = {}
            crop_error = f"Failed to load crop recommendation model: {exc}"
    else:
        crop_error = f"Missing crop recommendation model artifacts ({CROP_MODEL_PATH} and {CROP_META_PATH})."


def preprocess_image(raw_bytes: bytes, input_size=(224, 224)) -> np.ndarray:
    img = Image.open(io.BytesIO(raw_bytes))
    img = ImageOps.exif_transpose(img).convert("RGB")
    resampling = Image.Resampling.BILINEAR if hasattr(Image, "Resampling") else Image.BILINEAR
    img = img.resize(tuple(input_size), resampling)
    arr = np.asarray(img, dtype=np.float32)
    arr = (arr / 127.5) - 1.0  # Exact match to train_soil_detector.py / train_soil_model.py
    return np.expand_dims(arr, axis=0)


def run_stage1_detector(batch: np.ndarray) -> dict:
    soil_threshold = float(detector_meta.get("soilThreshold", DEFAULT_SOIL_THRESHOLD))
    non_soil_threshold = float(detector_meta.get("nonSoilThreshold", DEFAULT_NON_SOIL_THRESHOLD))

    soil_prob = float(detector_model.predict(batch, verbose=0).reshape(-1)[0])
    non_soil_prob = 1.0 - soil_prob

    if soil_prob <= non_soil_threshold:
        return {
            "status": "not_soil",
            "isSoil": False,
            "soilProbability": soil_prob,
            "nonSoilProbability": non_soil_prob,
            "threshold": {"soil": soil_threshold, "nonSoil": non_soil_threshold},
            "message": "This image does not appear to contain soil. Please upload a clear bare-soil photograph.",
        }

    if soil_prob < soil_threshold:
        return {
            "status": "unclear",
            "isSoil": None,
            "soilProbability": soil_prob,
            "nonSoilProbability": non_soil_prob,
            "threshold": {"soil": soil_threshold, "nonSoil": non_soil_threshold},
            "message": "Unable to verify whether this image contains soil. Please upload a clearer, closer bare-soil photograph.",
        }

    return {
        "status": "soil",
        "isSoil": True,
        "soilProbability": soil_prob,
        "nonSoilProbability": non_soil_prob,
        "threshold": {"soil": soil_threshold, "nonSoil": non_soil_threshold},
    }


def run_stage2_classifier(batch: np.ndarray) -> dict:
    min_conf = float(type_meta.get("minConfidence", DEFAULT_TYPE_MIN_CONF))
    probs = type_model.predict(batch, verbose=0)[0]
    ranked = sorted(
        [{"label": str(type_labels[i]), "probability": float(probs[i])} for i in range(len(type_labels))],
        key=lambda x: x["probability"],
        reverse=True,
    )
    top = ranked[0]

    if top["probability"] < min_conf:
        return {
            "available": True,
            "status": "insufficient_evidence",
            "isSoil": True,
            "provider": "flask-mobilenetv2",
            "modelName": type_meta.get("modelName", "scan2farm_soil_type_classifier"),
            "label": None,
            "confidence": top["probability"],
            "topPredictions": ranked[:6],
            "message": "Unable to identify the soil type. Please upload a clearer soil photograph.",
        }

    return {
        "available": True,
        "status": "classified",
        "isSoil": True,
        "provider": "flask-mobilenetv2",
        "modelName": type_meta.get("modelName", "scan2farm_soil_type_classifier"),
        "label": top["label"],
        "estimatedSoilId": top["label"].strip().lower(),
        "confidence": top["probability"],
        "topPredictions": ranked[:6],
    }


_load_models()


@app.get("/")
def serve_index():
    return send_from_directory(str(PROJECT_ROOT), "index.html")


@app.get("/health")
def health():
    assistant_info = {"aiConfigured": False, "provider": "fallback", "mode": "fallback"}
    try:
        try:
            from agri_routes import get_assistant_config
        except ImportError:
            from backend.agri_routes import get_assistant_config
        assistant_info = get_assistant_config()
    except Exception:
        pass
    return jsonify({
        "status": "ok",
        "detectorLoaded": detector_model is not None,
        "detectorError": detector_error,
        "detectorMeta": detector_meta,
        "modelLoaded": type_model is not None,
        "labels": type_labels,
        "typeError": type_error,
        "typeMeta": type_meta,
        "cropModelLoaded": crop_model is not None,
        "cropError": crop_error,
        "cropFeatures": crop_meta.get("features", []),
        "cropClassesCount": len(crop_meta.get("classes", [])),
        "minConfidence": float(type_meta.get("minConfidence", DEFAULT_TYPE_MIN_CONF)),
        "assistantConfigured": assistant_info["aiConfigured"],
        "assistantProvider": assistant_info["provider"],
        "assistantMode": assistant_info["mode"],
    })


@app.post("/detect")
def detect():
    if detector_model is None:
        return jsonify({
            "available": False,
            "status": "detector_unavailable",
            "error": detector_error or "Stage 1 binary soil detector is not installed.",
        }), 503

    if "image" not in request.files:
        return jsonify({"error": "No image file provided under form field 'image'."}), 400

    try:
        size = detector_meta.get("inputSize", [224, 224])
        batch = preprocess_image(request.files["image"].read(), input_size=size)
        return jsonify(run_stage1_detector(batch))
    except Exception as exc:
        return jsonify({"error": f"Image processing failed: {exc}"}), 400


@app.post("/predict")
def predict():
    if detector_model is None and type_model is None:
        return jsonify({
            "available": False,
            "status": "models_unavailable",
            "error": f"{detector_error} {type_error}".strip(),
        }), 503

    if "image" not in request.files:
        return jsonify({"error": "No image file provided under form field 'image'."}), 400

    try:
        raw_bytes = request.files["image"].read()
    except Exception as exc:
        return jsonify({"error": f"Could not read uploaded image: {exc}"}), 400

    if detector_model is None:
        return jsonify({
            "available": False,
            "status": "detector_unavailable",
            "error": detector_error or "Stage 1 binary soil detector is not installed.",
            "message": "Stage 1 binary soil detector is not installed. Refusing to run soil-type classification without soil-presence verification.",
        }), 503

    try:
        d_size = detector_meta.get("inputSize", [224, 224])
        d_batch = preprocess_image(raw_bytes, input_size=d_size)
        stage1_result = run_stage1_detector(d_batch)
    except Exception as exc:
        return jsonify({"error": f"Stage 1 image processing failed: {exc}"}), 400

    if stage1_result["status"] == "not_soil":
        return jsonify({
            "available": True,
            "status": "invalid_image",
            "isSoil": False,
            "soilProbability": stage1_result["soilProbability"],
            "message": stage1_result["message"],
        })

    if stage1_result["status"] == "unclear":
        return jsonify({
            "available": True,
            "status": "insufficient_evidence",
            "isSoil": None,
            "soilProbability": stage1_result["soilProbability"],
            "message": stage1_result["message"],
        })

    if type_model is None:
        return jsonify({
            "available": True,
            "status": "soil_verified_no_stage2",
            "isSoil": True,
            "soilProbability": stage1_result["soilProbability"],
            "message": "Valid soil photograph detected. Soil-type classification model is not installed.",
        })

    try:
        t_size = type_meta.get("inputSize", [224, 224])
        t_batch = preprocess_image(raw_bytes, input_size=t_size)
        result = run_stage2_classifier(t_batch)
        result["soilProbability"] = stage1_result["soilProbability"]
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": f"Stage 2 image processing failed: {exc}"}), 400


@app.post("/recommend")
def recommend():
    if crop_model is None:
        return jsonify({
            "available": False,
            "status": "model_unavailable",
            "error": crop_error or "Crop recommendation model is not installed.",
        }), 503

    payload = request.get_json(silent=True) or {}
    features = crop_meta.get("features", ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"])
    missing = []
    values = []

    for col in features:
        raw_val = payload.get(col)
        if raw_val is None or str(raw_val).strip() == "":
            missing.append(col)
            continue
        try:
            values.append(float(raw_val))
        except (TypeError, ValueError):
            return jsonify({"error": f"Field '{col}' must be a valid number."}), 400

    if missing:
        return jsonify({
            "available": True,
            "status": "missing_inputs",
            "missingFields": missing,
            "message": "Laboratory soil testing is required for accurate N, P, K, and pH values before generating crop recommendations.",
        }), 400

    # Enforce physically valid pH range
    if "ph" in features:
        ph_val = values[features.index("ph")]
        if ph_val < 0 or ph_val > 14:
            return jsonify({"error": "Soil pH must be between 0 and 14."}), 400

    try:
        arr = np.asarray([values], dtype=np.float64)
        probs = crop_model.predict_proba(arr)[0]
        classes = list(crop_model.classes_)
        ranked = sorted(
            [{"crop": str(classes[i]), "probability": float(probs[i])} for i in range(len(classes))],
            key=lambda x: x["probability"],
            reverse=True,
        )
        return jsonify({
            "available": True,
            "status": "recommended",
            "modelName": crop_meta.get("modelName", "scan2farm_crop_random_forest"),
            "recommendations": ranked[:5],
            "note": "Predictions are based on entered soil/weather measurements and the trained crop model.",
        })
    except Exception as exc:
        return jsonify({"error": f"Crop recommendation inference failed: {exc}"}), 500


# Register live weather, mandi price, and AI farming assistant routes
# (kept in agri_routes.py so all soil scanner endpoints above remain untouched)
try:
    from agri_routes import agri_bp
except ImportError:
    from backend.agri_routes import agri_bp
app.register_blueprint(agri_bp)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    print(f"Scan2Farm AI server starting at http://127.0.0.1:{port} (also http://localhost:{port})")
    app.run(host="127.0.0.1", port=port, debug=False)
