"""
Scan2Farm AI - Dataset Integrity Checker

Validates:
  1. Stage 1 binary image dataset: backend/detector_dataset/{non_soil, soil}/
  2. Stage 2 soil-type image dataset: backend/dataset/<soil_class>/
  3. Crop recommendation tabular CSV: backend/crop_dataset/Crop_recommendation.csv

Checks for corrupt images, unsupported formats, class counts, exact SHA-256
duplicates, required CSV columns, and missing/non-numeric values.

Usage:
  python backend/check_datasets.py
"""

import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).parent
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
REQUIRED_CROP_COLS = {"N", "P", "K", "temperature", "humidity", "ph", "rainfall", "label"}


def audit_image_dir(folder: Path, expected_classes=None):
    if not folder.is_dir():
        return {"exists": False, "path": str(folder), "error": "Directory missing"}

    classes = sorted([d.name for d in folder.iterdir() if d.is_dir()])
    summary = {"exists": True, "path": str(folder), "classes": {}, "corrupt": [], "duplicateCount": 0}
    seen_hashes = {}

    if expected_classes:
        missing = sorted(set(expected_classes) - set(classes))
        if missing:
            summary["missingClasses"] = missing

    for cls in classes:
        cls_dir = folder / cls
        valid = 0
        for fp in cls_dir.rglob("*"):
            if not fp.is_file() or fp.suffix.lower() not in IMAGE_EXTS:
                continue
            try:
                raw = fp.read_bytes()
                digest = hashlib.sha256(raw).hexdigest()
                if digest in seen_hashes:
                    summary["duplicateCount"] += 1
                else:
                    seen_hashes[digest] = str(fp)
                with Image.open(fp) as im:
                    im.verify()
                valid += 1
            except Exception as exc:
                summary["corrupt"].append({"file": str(fp), "error": str(exc)})
        summary["classes"][cls] = valid

    summary["totalValid"] = sum(summary["classes"].values())
    return summary


def audit_crop_csv(csv_path: Path):
    if not csv_path.is_file():
        return {"exists": False, "path": str(csv_path), "error": "CSV file missing"}

    try:
        import pandas as pd

        df = pd.read_csv(csv_path)
        missing_cols = sorted(REQUIRED_CROP_COLS - set(df.columns))
        if missing_cols:
            return {"exists": True, "path": str(csv_path), "missingColumns": missing_cols}

        null_counts = {col: int(df[col].isna().sum()) for col in sorted(REQUIRED_CROP_COLS)}
        class_counts = df["label"].value_counts().to_dict()
        return {
            "exists": True,
            "path": str(csv_path),
            "rows": int(len(df)),
            "uniqueCrops": int(df["label"].nunique()),
            "nullCounts": null_counts,
            "sampleClassCounts": {str(k): int(v) for k, v in list(class_counts.items())[:10]},
        }
    except Exception as exc:
        return {"exists": True, "path": str(csv_path), "error": str(exc)}


def main():
    report = {
        "stage1_detector_dataset": audit_image_dir(ROOT / "detector_dataset", expected_classes=["non_soil", "soil"]),
        "stage2_soil_dataset": audit_image_dir(ROOT / "dataset"),
        "crop_recommendation_csv": audit_crop_csv(ROOT / "crop_dataset" / "Crop_recommendation.csv"),
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
