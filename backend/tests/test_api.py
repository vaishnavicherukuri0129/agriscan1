"""
Scan2Farm AI - Automated Backend API Tests (pytest)

Run with:
  pytest backend/tests/test_api.py -v
"""

import io
import sys
from pathlib import Path

import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app as backend_app  # noqa: E402


@pytest.fixture
def client():
    backend_app.app.config["TESTING"] = True
    with backend_app.app.test_client() as c:
        yield c


def _make_jpeg_bytes(color=(120, 80, 50), size=(64, 64)):
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, format="JPEG")
    buf.seek(0)
    return buf


def test_index_serves_frontend(client):
    resp = client.get("/")
    assert resp.status_code == 200
    assert b"Scan2Farm AI" in resp.data


def test_health_reports_real_status(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert isinstance(data["detectorLoaded"], bool)
    assert isinstance(data["modelLoaded"], bool)
    assert isinstance(data["cropModelLoaded"], bool)


def test_detect_missing_file_returns_400_or_503(client):
    resp = client.post("/detect")
    if backend_app.detector_model is None:
        assert resp.status_code == 503
    else:
        assert resp.status_code == 400


def test_predict_missing_file_returns_400_or_503(client):
    resp = client.post("/predict")
    if backend_app.detector_model is None and backend_app.type_model is None:
        assert resp.status_code == 503
    else:
        assert resp.status_code == 400


def test_recommend_missing_fields_or_model(client):
    resp = client.post("/recommend", json={"N": 50})
    if backend_app.crop_model is None:
        assert resp.status_code == 503
        assert resp.get_json()["status"] == "model_unavailable"
    else:
        assert resp.status_code == 400
        assert resp.get_json()["status"] == "missing_inputs"


def test_preprocess_image_produces_normalized_rgb_tensor():
    raw = _make_jpeg_bytes((255, 127, 0)).getvalue()
    batch = backend_app.preprocess_image(raw, input_size=(224, 224))
    assert batch.shape == (1, 224, 224, 3)
    assert batch.dtype.name == "float32"
    assert batch.min() >= -1.01
    assert batch.max() <= 1.01


def test_predict_with_real_image_when_models_loaded(client):
    if backend_app.detector_model is None:
        pytest.skip("Stage 1 binary soil detector weights not installed yet.")
    resp = client.post(
        "/predict",
        data={"image": (_make_jpeg_bytes(), "sample.jpg")},
        content_type="multipart/form-data",
    )
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] in {"invalid_image", "insufficient_evidence", "soil_verified_no_stage2", "classified"}
