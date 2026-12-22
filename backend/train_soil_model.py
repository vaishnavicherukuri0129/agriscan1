"""
Scan2Farm AI - Stage 2 Soil-Type Classifier Training Script
Uses Transfer Learning on Google MobileNetV2 (Apache 2.0 License).

Expected dataset folder structure (legally licensed bare-soil image dataset):
  dataset/
    black/
    clay/
    loamy/
    red/
    sandy/
    silty/

Usage:
  python train_soil_model.py --data ./dataset --out ./model_artifacts --epochs 15

Preprocessing contract (kept OUTSIDE the saved Keras graph so backend and TF.js
produce IDENTICAL predictions with ZERO double-preprocessing bugs):
  - RGB color order
  - Resize bilinear to 224 x 224
  - Float32 normalized to [-1.0, 1.0] via (pixel / 127.5) - 1.0
  - Softmax output over `labels.json`

Outputs:
  model_artifacts/soil_model.keras
  model_artifacts/labels.json
  model_artifacts/soil_model_meta.json
  model_artifacts/eval_report.json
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
        tf.keras.layers.RandomRotation(0.15),
        tf.keras.layers.RandomZoom(0.1),
        tf.keras.layers.RandomContrast(0.1),
    ], name="train_augment")


def build_datasets(data_dir: Path, img_size=(224, 224), batch_size=16, seed=42):
    train_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        validation_split=0.2,
        subset="training",
        seed=seed,
        image_size=img_size,
        batch_size=batch_size,
        label_mode="categorical",
        interpolation="bilinear",
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        validation_split=0.2,
        subset="validation",
        seed=seed,
        image_size=img_size,
        batch_size=batch_size,
        label_mode="categorical",
        interpolation="bilinear",
    )
    class_names = list(train_ds.class_names)
    augmenter = build_augmenter()
    autotune = tf.data.AUTOTUNE

    train_ds = train_ds.map(
        lambda x, y: (augmenter(x, training=True), y), num_parallel_calls=autotune
    )
    train_ds = train_ds.map(preprocess, num_parallel_calls=autotune).prefetch(autotune)
    val_ds = val_ds.map(preprocess, num_parallel_calls=autotune).prefetch(autotune)
    return train_ds, val_ds, class_names


def build_model(num_classes: int, img_size=(224, 224)):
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
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax", name="soil_type_probs")(x)

    model = tf.keras.Model(inputs, outputs, name="scan2farm_soil_type_classifier")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model, base


def evaluate_model(model, val_ds, class_names):
    y_true = []
    y_pred = []
    for images, labels in val_ds:
        preds = model.predict(images, verbose=0)
        y_true.extend(np.argmax(labels.numpy(), axis=1).tolist())
        y_pred.extend(np.argmax(preds, axis=1).tolist())

    report = classification_report(
        y_true, y_pred, target_names=class_names, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(class_names)))).tolist()
    return {
        "report": report,
        "confusion_matrix_labels": class_names,
        "confusion_matrix": cm,
    }


def main():
    parser = argparse.ArgumentParser(description="Train Scan2Farm AI Stage 2 Soil Classifier")
    parser.add_argument("--data", required=True, help="Path to labeled soil image dataset directory")
    parser.add_argument("--out", default="./model_artifacts", help="Output folder for trained model")
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--finetune-epochs", type=int, default=8)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--min-confidence", type=float, default=0.65)
    args = parser.parse_args()

    data_dir = Path(args.data)
    out_dir = Path(args.out)
    if not data_dir.exists():
        raise SystemExit(f"Dataset directory not found: {data_dir}")

    out_dir.mkdir(parents=True, exist_ok=True)
    train_ds, val_ds, class_names = build_datasets(data_dir, batch_size=args.batch_size)
    if len(class_names) < 2:
        raise SystemExit(f"Expected at least 2 soil class folders, found: {class_names}")

    print(f"Found {len(class_names)} classes: {class_names}")
    model, base = build_model(len(class_names))

    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=4, restore_best_weights=True, monitor="val_loss")
    ]
    model.fit(train_ds, validation_data=val_ds, epochs=args.epochs, callbacks=callbacks)

    base.trainable = True
    for layer in base.layers[:-30]:
        layer.trainable = False
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    model.fit(train_ds, validation_data=val_ds, epochs=args.finetune_epochs, callbacks=callbacks)

    model_path = out_dir / "soil_model.keras"
    labels_path = out_dir / "labels.json"
    meta_path = out_dir / "soil_model_meta.json"
    report_path = out_dir / "eval_report.json"

    model.save(model_path)
    labels_path.write_text(json.dumps(class_names, indent=2), encoding="utf-8")
    meta = {
        "modelName": "scan2farm_soil_type_classifier",
        "backbone": "MobileNetV2 (Apache 2.0)",
        "labels": class_names,
        "inputSize": [224, 224],
        "colorOrder": "RGB",
        "preprocessing": "mobilenet_v2_neg1_pos1",
        "minConfidence": args.min_confidence,
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    eval_data = evaluate_model(model, val_ds, class_names)
    report_path.write_text(json.dumps(eval_data, indent=2), encoding="utf-8")

    print(f"Saved model to: {model_path}")
    print(f"Saved labels to: {labels_path}")
    print(f"Saved metadata to: {meta_path}")
    print(f"Saved evaluation report to: {report_path}")
    print(f"Validation accuracy: {eval_data['report'].get('accuracy', 0.0):.4f}")


if __name__ == "__main__":
    main()
