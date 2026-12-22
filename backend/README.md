# Scan2Farm AI — Backend Setup with Kaggle Datasets

This backend trains and serves **three real ML models** using verified Kaggle datasets:

1. **Crop Recommendation (Apache 2.0):** `atharvaingle/crop-recommendation-dataset` (2,200 rows, 22 crops: `N, P, K, temperature, humidity, ph, rainfall, label`).
2. **Stage 2 Soil-Type Classifier & Stage 1 Soil Positives:**
   - Default: `jayaprakashpondy/soil-image-dataset`
   - Optional larger alternative (CC BY-NC-SA 4.0, non-commercial): `ai4a-lab/comprehensive-soil-classification-datasets`
3. **Stage 1 Non-Soil Negatives (CC BY-NC-SA 4.0, non-commercial):** `prasunroy/natural-images` (airplanes, cars, cats, dogs, flowers, fruits, motorbikes, people).

> **Note:** Check the exact license badge on each Kaggle dataset page before any commercial deployment. Also, adding your own real bare-soil close-ups and building/fish/hand negatives improves Stage 1 rejection accuracy dramatically.

## 1. Install Python 3.12 & Dependencies

```powershell
cd c:\Users\MOUNIKA\Desktop\AgriSmart\backend
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## 2. Configure Your Kaggle API Token

1. Log in to https://www.kaggle.com/ → **Settings** → **API** → **Create New Token**.
2. Save the downloaded `kaggle.json` file to:
   ```text
   %USERPROFILE%\.kaggle\kaggle.json
   ```

## 3. Download & Organize the Kaggle Datasets

```powershell
python download_kaggle_datasets.py
```

(To use AI4A Lab's larger dataset instead: `python download_kaggle_datasets.py --soil-slug ai4a-lab/comprehensive-soil-classification-datasets`.)

The script validates every image with Pillow, removes exact SHA-256 duplicates, organizes `backend/dataset/<class>/`, `backend/detector_dataset/{soil, non_soil}/`, and `backend/crop_dataset/Crop_recommendation.csv`, and prints exact class counts without mislabelling unknown classes.

## 4. Verify Datasets, Train Models & Run Tests

```powershell
python check_datasets.py
python train_soil_detector.py --data ./detector_dataset --out ./model_artifacts --epochs 12
python train_soil_model.py --data ./dataset --out ./model_artifacts --epochs 15
python train_crop_model.py --data ./crop_dataset/Crop_recommendation.csv --out ./model_artifacts
pytest tests/test_api.py -v
```

Review the real validation metrics in:
- `backend/model_artifacts/soil_detector_eval.json`
- `backend/model_artifacts/eval_report.json`
- `backend/model_artifacts/crop_eval_report.json`

## 5. Start Scan2Farm AI

Double-click **`start.bat`** in `c:\Users\MOUNIKA\Desktop\AgriSmart` (or run `python backend\app.py`), then open **`http://localhost:5000`**.
