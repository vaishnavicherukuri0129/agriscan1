"""
Scan2Farm AI - Validated Crop Recommendation Model Training Script

Trains a scikit-learn RandomForestClassifier on a legally licensed tabular
crop recommendation dataset (e.g., CC0 / Apache 2.0 `Crop_recommendation.csv`
containing columns: N, P, K, temperature, humidity, ph, rainfall, label).

Evaluates with 5-fold stratified cross-validation AND a held-out 20% test split.
Never fabricates metrics or sample crop rules.

Usage:
  python backend/train_crop_model.py --data ./backend/crop_dataset/Crop_recommendation.csv --out ./backend/model_artifacts
"""

import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split

FEATURE_COLS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


def main():
    parser = argparse.ArgumentParser(description="Train Scan2Farm AI Crop Recommendation Model")
    parser.add_argument("--data", required=True, help="Path to Crop_recommendation.csv")
    parser.add_argument("--out", default="./model_artifacts", help="Output directory")
    parser.add_argument("--n-estimators", type=int, default=200)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    csv_path = Path(args.data)
    if not csv_path.is_file():
        raise SystemExit(f"Dataset CSV not found: {csv_path}")

    df = pd.read_csv(csv_path)
    required = set(FEATURE_COLS + ["label"])
    missing = sorted(required - set(df.columns))
    if missing:
        raise SystemExit(f"Missing required CSV columns: {missing}")

    df = df.dropna(subset=FEATURE_COLS + ["label"]).copy()
    for col in FEATURE_COLS:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=FEATURE_COLS)
    df["label"] = df["label"].astype(str).str.strip()

    if len(df) < 50:
        raise SystemExit(f"Dataset too small ({len(df)} valid rows). Provide a real validated dataset.")

    X = df[FEATURE_COLS].values.astype(np.float64)
    y = df["label"].values
    classes = sorted(df["label"].unique().tolist())

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=args.seed, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=args.n_estimators,
        random_state=args.seed,
        n_jobs=-1,
        class_weight="balanced",
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=args.seed)
    cv_scores = cross_val_score(clf, X_train, y_train, cv=cv, scoring="accuracy")

    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)
    report = classification_report(y_test, y_pred, target_names=classes, output_dict=True, zero_division=0)
    cm = confusion_matrix(y_test, y_pred, labels=classes).tolist()

    feature_ranges = {
        col: {"min": float(df[col].min()), "max": float(df[col].max())}
        for col in FEATURE_COLS
    }

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    model_path = out_dir / "crop_model.joblib"
    meta_path = out_dir / "crop_model_meta.json"
    eval_path = out_dir / "crop_eval_report.json"

    joblib.dump(clf, model_path)
    meta = {
        "modelName": "scan2farm_crop_random_forest",
        "features": FEATURE_COLS,
        "classes": classes,
        "featureRanges": feature_ranges,
        "rowsUsed": int(len(df)),
        "note": "Requires laboratory-measured N, P, K, pH plus local temperature, humidity, and rainfall.",
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    eval_data = {
        "cvAccuracyMean": float(cv_scores.mean()),
        "cvAccuracyStd": float(cv_scores.std()),
        "testAccuracy": float(report.get("accuracy", 0.0)),
        "classificationReport": report,
        "confusionMatrixLabels": classes,
        "confusionMatrix": cm,
    }
    eval_path.write_text(json.dumps(eval_data, indent=2), encoding="utf-8")

    print(f"Saved crop model to: {model_path}")
    print(f"Saved metadata to: {meta_path}")
    print(f"Saved evaluation report to: {eval_path}")
    print(f"5-fold CV accuracy: {cv_scores.mean():.4f} +/- {cv_scores.std():.4f}")
    print(f"Held-out test accuracy: {report.get('accuracy', 0.0):.4f}")


if __name__ == "__main__":
    main()
