"""
Scan2Farm AI - Official Kaggle Dataset Downloader & Organizer

Downloads real, verified Kaggle datasets using the official Kaggle API
(requires your own Kaggle account token at %USERPROFILE%\.kaggle\kaggle.json):

  1. Crop Recommendation (Apache 2.0):
       atharvaingle/crop-recommendation-dataset
       -> backend/crop_dataset/Crop_recommendation.csv

  2. Soil Types Image Dataset (Stage 2 + Stage 1 `soil/` positives):
       Default: jayaprakashpondy/soil-image-dataset
       Optional: --soil-slug ai4a-lab/comprehensive-soil-classification-datasets
       (Review license terms on Kaggle before commercial use; CC BY-NC-SA 4.0 is non-commercial.)
       -> backend/dataset/<class_name>/
       -> copies valid images into backend/detector_dataset/soil/

  3. Non-Soil Negatives (Stage 1 `non_soil/` negatives, CC BY-NC-SA 4.0):
       prasunroy/natural-images
       (airplanes, cars, cats, dogs, flowers, fruits, motorbikes, people)
       -> copies valid images into backend/detector_dataset/non_soil/

Usage:
  cd backend
  python download_kaggle_datasets.py
  python download_kaggle_datasets.py --soil-slug ai4a-lab/comprehensive-soil-classification-datasets
  python download_kaggle_datasets.py --skip-non-soil   # if supplying your own non_soil photos
"""

import argparse
import hashlib
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).parent
RAW_DIR = ROOT / "kaggle_raw"
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}

DEFAULT_CROP_SLUG = "atharvaingle/crop-recommendation-dataset"
DEFAULT_SOIL_SLUG = "jayaprakashpondy/soil-image-dataset"
DEFAULT_NON_SOIL_SLUG = "prasunroy/natural-images"

# Canonical folder normalization (ONLY maps obvious folder-name variants of the same class;
# unknown classes are preserved under their own cleaned folder name so no data is mislabelled!)
CLASS_ALIASES = {
    "black soil": "black",
    "black": "black",
    "clay soil": "clay",
    "clay": "clay",
    "loamy soil": "loamy",
    "loamy": "loamy",
    "loam": "loamy",
    "red soil": "red",
    "red": "red",
    "sandy soil": "sandy",
    "sandy": "sandy",
    "sand": "sandy",
    "silty soil": "silty",
    "silty": "silty",
    "silt": "silty",
    "alluvial soil": "alluvial",
    "alluvial": "alluvial",
}


def check_kaggle_auth():
    kaggle_json = Path.home() / ".kaggle" / "kaggle.json"
    if not kaggle_json.is_file():
        raise SystemExit(
            f"Kaggle API token not found at {kaggle_json}.\n"
            "How to get it:\n"
            "  1. Sign in to https://www.kaggle.com/ -> Settings -> API -> Create New Token\n"
            f"  2. Save the downloaded kaggle.json to: {kaggle_json}\n"
            "  3. Re-run: python download_kaggle_datasets.py"
        )


def download_and_extract(slug: str, dest: Path):
    dest.mkdir(parents=True, exist_ok=True)
    print(f"\n[Kaggle] Downloading {slug} -> {dest}")
    cmd = [
        sys.executable, "-m", "kaggle", "datasets", "download",
        "-d", slug, "-p", str(dest), "--unzip", "--force"
    ]
    proc = subprocess.run(cmd, check=False)
    if proc.returncode != 0:
        # Handle rare cases where --unzip leaves nested zip files
        raise SystemExit(f"Kaggle download failed for '{slug}' (exit {proc.returncode}). Check your token and internet connection.")
    for zp in dest.rglob("*.zip"):
        extract_to = zp.parent / zp.stem
        extract_to.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(zp, "r") as zf:
            zf.extractall(extract_to)
        zp.unlink()


def is_valid_image(fp: Path) -> bool:
    if not fp.is_file() or fp.suffix.lower() not in IMAGE_EXTS:
        return False
    try:
        with Image.open(fp) as im:
            im.verify()
        return True
    except Exception:
        return False


def copy_unique_image(src: Path, dst_dir: Path, seen_hashes: set) -> bool:
    try:
        digest = hashlib.sha256(src.read_bytes()).hexdigest()
    except Exception:
        return False
    if digest in seen_hashes:
        return False
    seen_hashes.add(digest)
    dst_dir.mkdir(parents=True, exist_ok=True)
    out = dst_dir / f"{digest[:12]}{src.suffix.lower()}"
    shutil.copy2(src, out)
    return True


def organize_crop_dataset(raw_crop_dir: Path):
    csvs = list(raw_crop_dir.rglob("*.csv"))
    if not csvs:
        print(f"[WARN] No CSV found under {raw_crop_dir}")
        return
    dst = ROOT / "crop_dataset" / "Crop_recommendation.csv"
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(csvs[0], dst)
    print(f"[Crop] Saved dataset CSV -> {dst} (from {csvs[0].name})")


def organize_soil_datasets(raw_soil_dir: Path, copy_to_detector: bool = True):
    # Find leaf directories that directly contain images
    class_dirs = []
    for d in sorted(raw_soil_dir.rglob("*")):
        if not d.is_dir():
            continue
        direct_imgs = [p for p in d.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
        if direct_imgs:
            class_dirs.append((d, direct_imgs))

    if not class_dirs:
        print(f"[WARN] No labeled image folders found under {raw_soil_dir}")
        return

    stage2_root = ROOT / "dataset"
    stage1_soil = ROOT / "detector_dataset" / "soil"
    seen_stage2 = set()
    seen_stage1 = set()
    counts = {}

    for cls_dir, imgs in class_dirs:
        raw_name = cls_dir.name.strip().lower().replace("_", " ").replace("-", " ")
        canonical = CLASS_ALIASES.get(raw_name, raw_name.replace(" ", "_"))
        out_cls = stage2_root / canonical
        added = 0
        for img_fp in imgs:
            if not is_valid_image(img_fp):
                continue
            if copy_unique_image(img_fp, out_cls, seen_stage2):
                added += 1
            if copy_to_detector:
                copy_unique_image(img_fp, stage1_soil, seen_stage1)
        counts[canonical] = counts.get(canonical, 0) + added

    print("[Soil Stage 2] Organized classes (unique valid images):")
    for k in sorted(counts):
        print(f"  - {k}: {counts[k]}")
    if copy_to_detector:
        print(f"[Soil Stage 1] Total unique soil positives -> {len(seen_stage1)} in {stage1_soil}")


def organize_non_soil_dataset(raw_neg_dir: Path, max_per_class: int = 250):
    stage1_neg = ROOT / "detector_dataset" / "non_soil"
    seen = set()
    counts = {}

    for d in sorted(raw_neg_dir.rglob("*")):
        if not d.is_dir():
            continue
        imgs = [p for p in sorted(d.iterdir()) if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
        if not imgs:
            continue
        taken = 0
        for img_fp in imgs:
            if taken >= max_per_class:
                break
            if not is_valid_image(img_fp):
                continue
            if copy_unique_image(img_fp, stage1_neg, seen):
                taken += 1
        counts[d.name] = taken

    print(f"[Soil Stage 1] Total unique non-soil negatives -> {len(seen)} in {stage1_neg}")
    for k in sorted(counts):
        print(f"  - {k}: {counts[k]}")


def main():
    parser = argparse.ArgumentParser(description="Download and organize Kaggle datasets for Scan2Farm AI")
    parser.add_argument("--crop-slug", default=DEFAULT_CROP_SLUG)
    parser.add_argument("--soil-slug", default=DEFAULT_SOIL_SLUG)
    parser.add_argument("--non-soil-slug", default=DEFAULT_NON_SOIL_SLUG)
    parser.add_argument("--max-neg-per-class", type=int, default=250)
    parser.add_argument("--skip-crop", action="store_true")
    parser.add_argument("--skip-soil", action="store_true")
    parser.add_argument("--skip-non-soil", action="store_true")
    args = parser.parse_args()

    check_kaggle_auth()
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    if not args.skip_crop:
        crop_raw = RAW_DIR / "crop"
        download_and_extract(args.crop_slug, crop_raw)
        organize_crop_dataset(crop_raw)

    if not args.skip_soil:
        soil_raw = RAW_DIR / "soil"
        download_and_extract(args.soil_slug, soil_raw)
        organize_soil_datasets(soil_raw, copy_to_detector=True)

    if not args.skip_non_soil:
        neg_raw = RAW_DIR / "non_soil"
        download_and_extract(args.non_soil_slug, neg_raw)
        organize_non_soil_dataset(neg_raw, max_per_class=args.max_neg_per_class)

    print("\nDone! Next steps:")
    print("  1. python check_datasets.py")
    print("  2. python train_soil_detector.py --data ./detector_dataset --out ./model_artifacts --epochs 12")
    print("  3. python train_soil_model.py --data ./dataset --out ./model_artifacts --epochs 15")
    print("  4. python train_crop_model.py --data ./crop_dataset/Crop_recommendation.csv --out ./model_artifacts")
    print("  5. pytest tests/test_api.py -v")
    print("  6. python app.py  (or double-click start.bat)")


if __name__ == "__main__":
    main()
