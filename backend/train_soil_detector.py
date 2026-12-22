"""
Scan2Farm AI - Stage 1 Binary Soil-vs-Non-Soil Classifier Training Script
Uses Transfer Learning on Google MobileNetV2 (Apache 2.0 License).

Purpose:
  Replaces generic ImageNet / COCO object-label rejection (which falsely rejects
  granular, rocky, sandy, clay, red, brown, and black bare-soil close-ups as
  "Building / Structure Detected").

Expected dataset folder structure (legally licensed images):
  detector_dataset/
    non_soil/   (humans, animals, vehicles, buildings, plants-only, furniture, etc.)
    soil/       (close-up bare soil: granular, rocky, sandy, clay, loamy, silty, red, brown, black)

Usage:
  python train_soil_detector.py --data ./detector_dataset --out ./model_artifacts --epochs 12

Outputs:
  model_artifacts/soil_detector.keras
  model_artifacts/soil_detector_meta.json
  model_artifacts/soil_detector_eval.json  (real validation precision/recall/F1/AUC)

Preprocessing contract (kept OUTSIDE the saved Keras graph for clean TF.js export):
  - RGB color order
  - Resize bilinear to 224 x 224
  - Float32 normalized to [-1.0, 1.0] via (pixel / 127.5) - 1.0
  - Sigmoid output = P(soil)
"""

import argparse
import json
from pathlib import Path

import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix


def preprocess(images, labels):
    x = tf.cast(images, tf.float32)
    x = (x / 127.5) - 1.0
    return x, labels


def build_augmenter():
    return tf.keras.Sequential([
        tf.keras.layers.RandomFlip("horizontal_and_vertical"),
        tf.keras.layers.RandomRotation(0.2),
        tf.keras.layers.RandomZoom(0.15),
        tf.keras.layers.RandomContrast(0.15),
    ], name="train_augment")


def build_datasets(data_dir: Path, img_size=(224, 224), batch_size=16, seed=42):
    train_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        class_names=["non_soil", "soil"],  # explicit: 0 = non_soil, 1 = soil
        validation_split=0.2,
        subset="training",
        seed=seed,
        image_size=img_size,
        batch_size=batch_size,
        label_mode="binary",
        interpolation="bilinear",
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        class_names=["non_soil", "soil"],
        validation_split=0.2,
        subset="validation",
        seed=seed,
        image_size=img_size,
        batch_size=batch_size,
        label_mode="binary",
        interpolation="bilinear",
    )

    augmenter = build_augmenter()
    autotune = tf.data.AUTOTUNE

    train_ds = train_ds.map(
        lambda x, y: (augmenter(x, training=True), y), num_parallel_calls=autotune
    )
    train_ds = train_ds.map(preprocess, num_parallel_calls=autotune).prefetch(autotune)
    val_ds = val_ds.map(preprocess, num_parallel_calls=autotune).prefetch(autotune)
    return train_ds, val_ds


def build_model(img_size=(224, 224)):
    base = tf.keras.applications.MobileNetV2(
        input_shape=img_size + (3,),
        include_top=False,
        weights="imagenet",
    )
    base.trainable = False

    inputs = tf.keras.Input(shape=img_size + (3,), name="rgb_normalized")
    x = base(inputs, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)
    outputs = tf.keras.layers.Dense(1, activation="sigmoid", name="soil_probability")(x)

    model = tf.keras.Model(inputs, outputs, name="scan2farm_soil_detector")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="binary_crossentropy",
        metrics=["accuracy", tf.keras.metrics.AUC(name="auc")],
    )
    return model, base


def evaluate_model(model, val_ds, threshold=0.65):
    y_true = []
    y_prob = []
    for images, labels in val_ds:
        preds = model.predict(images, verbose=0).reshape(-1)
        y_true.extend(labels.numpy().reshape(-1).astype(int).tolist())
        y_prob.extend(preds.tolist())

    y_pred = [1 if p >= threshold else 0 for p in y_prob]
    report = classification_report(
        y_true, y_pred, target_names=["non_soil", "soil"], output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1]).tolist()
    return {
        "threshold": threshold,
        "report": report,
        "confusion_matrix_labels": ["non_soil", "soil"],
        "confusion_matrix": cm,
    }


def main():
    parser = argparse.ArgumentParser(description="Train Scan2Farm AI Stage 1 Binary Soil Detector")
    parser.add_argument("--data", required=True, help="Directory with non_soil/ and soil/ subfolders")
    parser.add_argument("--out", default="./model_artifacts", help="Output folder")
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--finetune-epochs", type=int, default=6)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--soil-threshold", type=float, default=0.65)
    parser.add_argument("--non-soil-threshold", type=float, default=0.35)
    args = parser.parse_args()

    data_dir = Path(args.data)
    out_dir = Path(args.out)
    if not (data_dir / "non_soil").is_dir() or not (data_dir / "soil").is_dir():
        raise SystemExit(
            f"Expected subfolders {data_dir / 'non_soil'} and {data_dir / 'soil'}."
        )

    out_dir.mkdir(parents=True, exist_ok=True)
    train_ds, val_ds = build_datasets(data_dir, batch_size=args.batch_size)

    model, base = build_model()
    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=4, restore_best_weights=True, monitor="val_loss")
    ]
    model.fit(train_ds, validation_data=val_ds, epochs=args.epochs, callbacks=callbacks)

    # Fine-tune top MobileNetV2 layers on close-up soil textures vs non-soil scenes
    base.trainable = True
    for layer in base.layers[:-30]:
        layer.trainable = False
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss="binary_crossentropy",
        metrics=["accuracy", tf.keras.metrics.AUC(name="auc")],
    )
    model.fit(train_ds, validation_data=val_ds, epochs=args.finetune_epochs, callbacks=callbacks)

    model_path = out_dir / "soil_detector.keras"
    meta_path = out_dir / "soil_detector_meta.json"
    eval_path = out_dir / "soil_detector_eval.json"

    model.save(model_path)
    meta = {
        "modelName": "scan2farm_soil_detector",
        "backbone": "MobileNetV2 (Apache 2.0)",
        "classes": ["non_soil", "soil"],
        "inputSize": [224, 224],
        "colorOrder": "RGB",
        "preprocessing": "mobilenet_v2_neg1_pos1",
        "soilThreshold": args.soil_threshold,
        "nonSoilThreshold": args.non_soil_threshold,
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    eval_data = evaluate_model(model, val_ds, threshold=args.soil_threshold)
    eval_path.write_text(json.dumps(eval_data, indent=2), encoding="utf-8")

    print(f"Saved binary soil detector to: {model_path}")
    print(f"Saved metadata to: {meta_path}")
    print(f"Saved evaluation report to: {eval_path}")
    print(f"Validation accuracy (@{args.soil_threshold}): {eval_data['report'].get('accuracy', 0.0):.4f}")


if __name__ == "__main__":
    main()
