"""Loads the MobileNetV2 leaf model and returns the top matches for an image."""

import os

import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForImageClassification

MODEL_DIR = os.environ.get("MODEL_DIR", "/app/model")

# Raw PlantVillage folder names, in the index order the model was trained with.
CLASSES = [
    "Apple___Apple_scab", "Apple___Black_rot", "Apple___Cedar_apple_rust", "Apple___healthy",
    "Blueberry___healthy", "Cherry_(including_sour)___Powdery_mildew", "Cherry_(including_sour)___healthy",
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot", "Corn_(maize)___Common_rust_",
    "Corn_(maize)___Northern_Leaf_Blight", "Corn_(maize)___healthy", "Grape___Black_rot",
    "Grape___Esca_(Black_Measles)", "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)", "Grape___healthy",
    "Orange___Haunglongbing_(Citrus_greening)", "Peach___Bacterial_spot", "Peach___healthy",
    "Pepper,_bell___Bacterial_spot", "Pepper,_bell___healthy", "Potato___Early_blight", "Potato___Late_blight",
    "Potato___healthy", "Raspberry___healthy", "Soybean___healthy", "Squash___Powdery_mildew",
    "Strawberry___Leaf_scorch", "Strawberry___healthy", "Tomato___Bacterial_spot", "Tomato___Early_blight",
    "Tomato___Late_blight", "Tomato___Leaf_Mold", "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite", "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus", "Tomato___Tomato_mosaic_virus", "Tomato___healthy",
]


class LeafModel:
    def __init__(self) -> None:
        torch.set_num_threads(max(1, (os.cpu_count() or 2) // 2))
        self.processor = AutoImageProcessor.from_pretrained(MODEL_DIR)
        self.model = AutoModelForImageClassification.from_pretrained(MODEL_DIR).eval()
        assert self.model.config.num_labels == len(CLASSES), "Model classes do not match CLASSES"
        # Readable names from the model config, used to give the chat assistant context
        self.readable = {CLASSES[i]: self.model.config.id2label[i] for i in range(len(CLASSES))}

    def predict(self, image: Image.Image, k: int = 3) -> list[dict]:
        pixels = self.processor(images=image.convert("RGB"), return_tensors="pt")["pixel_values"]
        with torch.no_grad():
            probs = self.model(pixel_values=pixels).logits.softmax(1)[0]
        top = probs.topk(k)
        return [{"label": CLASSES[i], "confidence": round(float(p), 4)}
                for i, p in zip(top.indices.tolist(), top.values.tolist())]
