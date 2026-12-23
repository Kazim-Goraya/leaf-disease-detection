"""
Measure the model on a labelled image folder and write the results as JSON.

The JSON feeds the website's About page (accuracy, per-class F1, confusion matrix)
and the low-confidence threshold used on the Diagnose page.

Usage:
    python scripts/evaluate.py DATA_DIR [--out frontend/src/data/metrics.json]

DATA_DIR must contain valid/<class>/*.jpg and may contain test/*.jpg (unlabelled spot-check photos).
"""

import argparse
import json
import os
import time
from datetime import date

import torch
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from transformers import AutoModelForImageClassification

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(ROOT, "assets", "plant-model")

# Same preprocessing as the model's preprocessor_config.json
TRANSFORM = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]),
])


def pick(rows):
    """Highest cut-off at which predictions below it are wrong at least 1 time in 4.

    Below that line a result is too unreliable to present without a warning,
    so the site shows "Not sure about this one" there.
    """
    ok = [r["threshold"] for r in rows if r["accuracy_below"] <= 0.75]
    return max(ok) if ok else rows[0]["threshold"]


def choose_threshold(conf, correct):
    rows = []
    for t in [x / 100 for x in range(30, 96, 5)]:
        above = conf >= t
        n_above = int(above.sum())
        rows.append({
            "threshold": t,
            "share_above": round(n_above / len(conf), 4),
            "accuracy_above": round(float(correct[above].float().mean()) if n_above else 1.0, 4),
            "accuracy_below": round(float(correct[~above].float().mean()) if n_above < len(conf) else 1.0, 4),
            "errors_below": round(float((~correct[~above]).sum() / max(1, int((~correct).sum()))), 4),
        })
    return pick(rows), rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("data_dir")
    ap.add_argument("--out", default=os.path.join(ROOT, "frontend", "src", "data", "metrics.json"))
    ap.add_argument("--model", default=MODEL_DIR)
    args = ap.parse_args()

    torch.set_num_threads(os.cpu_count() or 4)
    model = AutoModelForImageClassification.from_pretrained(args.model).eval()
    ds = datasets.ImageFolder(os.path.join(args.data_dir, "valid"), TRANSFORM)
    classes = ds.classes
    assert len(classes) == model.config.num_labels, "Class folders do not match the model"
    loader = DataLoader(ds, batch_size=64, num_workers=3)

    t0 = time.time()
    all_conf, all_pred, all_true = [], [], []
    with torch.no_grad():
        for i, (x, y) in enumerate(loader, 1):
            p = model(pixel_values=x).logits.softmax(1)
            c, pred = p.max(1)
            all_conf.append(c); all_pred.append(pred); all_true.append(y)
            if i % 20 == 0:
                print(f"  {i * 64}/{len(ds)} images, {time.time() - t0:.0f}s", flush=True)
    conf, pred, true = torch.cat(all_conf), torch.cat(all_pred), torch.cat(all_true)
    correct = pred == true

    n = len(classes)
    cm = torch.zeros(n, n, dtype=torch.long)
    for t_, p_ in zip(true.tolist(), pred.tolist()):
        cm[t_, p_] += 1

    per_class = []
    for k in range(n):
        tp = int(cm[k, k]); fp = int(cm[:, k].sum()) - tp; fn = int(cm[k, :].sum()) - tp
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        per_class.append({"label": classes[k], "precision": round(precision, 4), "recall": round(recall, 4),
                          "f1": round(f1, 4), "support": int(cm[k, :].sum())})

    threshold, threshold_table = choose_threshold(conf, correct)

    # Unlabelled spot-check photos: record the prediction only
    test = []
    test_dir = os.path.join(args.data_dir, "test")
    if os.path.isdir(test_dir):
        from PIL import Image
        for f in sorted(os.listdir(test_dir)):
            x = TRANSFORM(Image.open(os.path.join(test_dir, f)).convert("RGB")).unsqueeze(0)
            with torch.no_grad():
                p = model(pixel_values=x).logits.softmax(1)[0]
            test.append({"file": f, "label": classes[int(p.argmax())], "confidence": round(float(p.max()), 4)})

    out = {
        "measured_on": date.today().isoformat(),
        "dataset": "New Plant Diseases Dataset (Augmented), validation split",
        "images": len(ds),
        "accuracy": round(float(correct.float().mean()), 4),
        "macro_f1": round(sum(c["f1"] for c in per_class) / n, 4),
        "classes": classes,
        "per_class": per_class,
        "confusion_matrix": cm.tolist(),
        "low_confidence_threshold": threshold,
        "threshold_table": threshold_table,
        "test_photos": test,
    }
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=1)
    print(f"Accuracy {out['accuracy'] * 100:.2f}% | macro F1 {out['macro_f1']:.4f} | "
          f"threshold {threshold} | {time.time() - t0:.0f}s -> {args.out}")


if __name__ == "__main__":
    main()
