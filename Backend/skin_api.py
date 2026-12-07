import json
import io
from pathlib import Path

import numpy as np
import tensorflow as tf
import keras

from PIL import Image
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware


# ==========================================
# CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "skin_model"

CONFIG_PATH = MODEL_DIR / "config.json"
WEIGHTS_PATH = MODEL_DIR / "model.weights.h5"

IMAGE_SIZE = (224, 224)

# Verified from the original training notebook
CLASS_NAMES = [
    "akiec",
    "bcc",
    "bkl",
    "df",
    "mel",
    "nv",
    "vasc"
]

CLASS_LABELS = {
    "akiec": "Actinic Keratoses",
    "bcc": "Basal Cell Carcinoma",
    "bkl": "Benign Keratosis-like Lesions",
    "df": "Dermatofibroma",
    "mel": "Melanoma",
    "nv": "Melanocytic Nevi",
    "vasc": "Vascular Lesions"
}


# ==========================================
# LOAD MODEL
# ==========================================

print("Loading Skin Disease Model...")

with open(CONFIG_PATH, "r") as file:
    model_config = json.load(file)

model = keras.models.model_from_json(json.dumps(model_config))
model.load_weights(WEIGHTS_PATH)

print("Skin model loaded successfully!")
print("Input shape:", model.input_shape)
print("Output shape:", model.output_shape)


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Skin Disease Screening API",
    description="AI-based skin lesion classification using EfficientNetB0",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "https://health-sync-beta-sable.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():
    return {
        "success": True,
        "message": "Skin Disease Screening API is running",
        "model": "EfficientNetB0",
        "classes": CLASS_NAMES
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health():
    return {
        "success": True,
        "model_loaded": model is not None,
        "model_name": "EfficientNetB0",
        "input_shape": str(model.input_shape),
        "output_shape": str(model.output_shape)
    }


# ==========================================
# IMAGE PREPROCESSING
# ==========================================

def preprocess_image(image_bytes):

    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # Match the original training image dimensions
        image = image.resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR
        )

        image_array = np.asarray(image, dtype=np.float32)

        # Do not divide by 255:
        # The original training pipeline did not explicitly
        # normalize pixels, and EfficientNet has internal rescaling.

        image_array = np.expand_dims(image_array, axis=0)

        return image_array

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid image: {str(error)}"
        )


# ==========================================
# SKIN DISEASE PREDICTION
# ==========================================

@app.post("/predict")
async def predict_skin(file: UploadFile = File(...)):

    allowed_types = [
        "image/jpeg",
        "image/jpg",
        "image/png"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG or PNG image."
        )

    try:
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty."
            )

        processed_image = preprocess_image(image_bytes)

        predictions = model.predict(
            processed_image,
            verbose=0
        )

        probabilities = predictions[0]

        predicted_index = int(np.argmax(probabilities))

        predicted_class = CLASS_NAMES[predicted_index]

        confidence = float(probabilities[predicted_index])

        all_probabilities = {
            CLASS_NAMES[i]: round(float(probabilities[i]) * 100, 2)
            for i in range(len(CLASS_NAMES))
        }

        return {
            "success": True,
            "prediction": predicted_class,
            "disease": CLASS_LABELS[predicted_class],
            "confidence": round(confidence * 100, 2),
            "probabilities": all_probabilities,
            "model": "EfficientNetB0",
            "message": (
                "This is an AI screening result, not a medical diagnosis. "
                "Please consult a qualified dermatologist for evaluation."
            )
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )


# ==========================================
# RUN SERVER
# ==========================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8010
    )