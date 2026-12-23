"""
Plant Disease Inference Script
Predicts disease class for a leaf image using the model in assets/plant-model.

Usage:
    python scripts/test_inference.py path/to/leaf.jpg
"""

import os
import sys
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForImageClassification

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "plant-model")


def load_model(model_dir: str, device: torch.device):
    processor = AutoImageProcessor.from_pretrained(model_dir)
    model = AutoModelForImageClassification.from_pretrained(model_dir).to(device).eval()
    print(f"Loaded model from: {model_dir} ({model.config.num_labels} classes)")
    return model, processor


def predict_image(model, processor, image_path: str, device: torch.device, k: int = 3):
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"Image not found: {image_path}")
    image = Image.open(image_path).convert("RGB")
    pixel_values = processor(images=image, return_tensors="pt")["pixel_values"].to(device)
    with torch.no_grad():
        probs = torch.softmax(model(pixel_values=pixel_values).logits, dim=1)[0]
    top = probs.topk(k)
    return [(model.config.id2label[i.item()], p.item()) for i, p in zip(top.indices, top.values)]


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: python scripts/test_inference.py path/to/leaf.jpg")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")
    model, processor = load_model(MODEL_DIR, device)

    preds = predict_image(model, processor, sys.argv[1], device)
    print(f"\nPrediction: {preds[0][0]} ({preds[0][1]*100:.2f}%)")
    print("\nTop 3 predictions:")
    for cls, prob in preds:
        print(f"  {cls}: {prob*100:.1f}%")
