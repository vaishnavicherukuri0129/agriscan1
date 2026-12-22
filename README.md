# Scan2Farm AI — Complete Genuine AI Pipeline

> **"Scan the Soil, Understand the Land, Choose the Right Crop."**

Scan2Farm AI connects your existing HTML/CSS/JS frontend to a unified **Flask backend (`backend/app.py`)** that serves both the website at `http://localhost:5000` and strictly genuine ML endpoints:

- **`GET /health`** — Real load status of Stage 1 soil detector, Stage 2 soil-type model, and crop model.
- **`POST /detect`** — Stage 1 binary soil-vs-non-soil classifier (`backend/model_artifacts/soil_detector.keras`).
- **`POST /predict`** — Full two-stage pipeline (binary detector → `backend/model_artifacts/soil_model.keras` + `labels.json`).
- **`POST /recommend`** — Trained Random Forest crop recommendation model (`backend/model_artifacts/crop_model.joblib` + `crop_model_meta.json`).

**Zero hardcoded soil guesses, zero colour-matching heuristics, zero fabricated confidence scores, and zero invented soil properties.**

---

## Step-by-Step Setup (Run on Your Machine)

### 1. Install Python 3.12
Download and install **Python 3.12** from https://www.python.org/downloads/ (check **"Add python.exe to PATH"**), OR run in PowerShell:
```powershell
winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
```

### 2. Create Virtual Environment & Install Dependencies
```powershell
cd c:\Users\MOUNIKA\Desktop\AgriSmart\backend
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Download Verified Kaggle Datasets
1. Save your Kaggle API token (`kaggle.json` from Kaggle → *Settings* → *API* → *Create New Token*) to `%USERPROFILE%\.kaggle\kaggle.json`.
2. Run:
   ```powershell
   python download_kaggle_datasets.py
   ```
   This downloads and organizes:
   - **Crop Recommendation (Apache 2.0):** `atharvaingle/crop-recommendation-dataset` → `backend/crop_dataset/Crop_recommendation.csv`
   - **Soil Images:** `jayaprakashpondy/soil-image-dataset` (or `--soil-slug ai4a-lab/comprehensive-soil-classification-datasets`, CC BY-NC-SA 4.0) → `backend/dataset/<class>/` and `backend/detector_dataset/soil/`
   - **Non-Soil Negatives (CC BY-NC-SA 4.0):** `prasunroy/natural-images` → `backend/detector_dataset/non_soil/`

   *(Review dataset licenses on Kaggle before any commercial use.)*

### 4. Validate Datasets & Train Real Models
```powershell
# Audit images, duplicates, corrupt files, and CSV columns
python check_datasets.py

# Train Stage 1 binary soil vs non-soil detector (MobileNetV2)
python train_soil_detector.py --data ./detector_dataset --out ./model_artifacts --epochs 12

# Train Stage 2 soil-type classifier (MobileNetV2)
python train_soil_model.py --data ./dataset --out ./model_artifacts --epochs 15

# Train Crop Recommendation Random Forest model (5-fold CV + 20% held-out test)
python train_crop_model.py --data ./crop_dataset/Crop_recommendation.csv --out ./model_artifacts
```
Real measured validation metrics are written to:
- `backend/model_artifacts/soil_detector_eval.json`
- `backend/model_artifacts/eval_report.json`
- `backend/model_artifacts/crop_eval_report.json`

### 5. Run Tests
```powershell
pytest tests/test_api.py -v
```

### 6. Start the Application
Double-click **`start.bat`** in `c:\Users\MOUNIKA\Desktop\AgriSmart` (or run `python backend\app.py`), then open **`http://localhost:5000`**.

Using `http://localhost:5000` enables live camera capture (`getUserMedia`) and same-origin API calls to `/health`, `/detect`, `/predict`, and `/recommend`.

---

## Remaining Limitations & Honest Status
- **Python 3.12**, **dependencies**, **licensed datasets**, and **trained model artifacts** are not installed in this environment yet (the automated `winget install` command was declined).
- Therefore, **no models have been trained or tested yet**, and the UI honestly reports **`AI Models Not Installed`** until you complete Steps 1–6 above.
- **Yield Prediction (`yieldEngine.js`)** remains gated until a validated yield dataset/model is connected.
- **Login/Profile (`authService.js`)** remains a clearly labelled local browser demo adapter.
- **Weather (`weatherService.js`)** uses demo scenarios until *Fetch Live Weather (Open-Meteo)* is clicked.
