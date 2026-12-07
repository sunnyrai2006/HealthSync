
from pathlib import Path
import json
from io import BytesIO

import numpy as np
import tensorflow as tf

from PIL import Image, UnidentifiedImageError

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# =====================================================
# 1. PROJECT CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_DIR = BASE_DIR / "Bone_Xray_Model"

MODEL_PATH = MODEL_DIR / "mura_densenet121_final.keras"

CONFIG_PATH = MODEL_DIR / "model_config.json"

IMAGE_SIZE = (224, 224)
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# =====================================================
# 2. LOAD MODEL CONFIGURATION
# =====================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Final model not found: {MODEL_PATH}"
    )

if not CONFIG_PATH.exists():
    raise FileNotFoundError(
        f"Model configuration not found: {CONFIG_PATH}"
    )

with open(CONFIG_PATH, "r", encoding="utf-8") as file:
    config = json.load(file)

# =====================================================
# 3. CREATE FASTAPI APPLICATION
# =====================================================

app = FastAPI(
    title="MURA Bone X-ray Screening API",
    description=(
        "Research prototype for Normal and Abnormal "
        "musculoskeletal X-ray image classification."
    ),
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

# =====================================================
# 4. LOAD TRAINED MODEL
# =====================================================

print("Loading DenseNet121 model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model loaded successfully!")
print("Prediction method: Highest probability (argmax)")

# =====================================================
# 5. IMAGE PREPROCESSING FUNCTION
# =====================================================

def preprocess_xray(image_bytes):

    try:
        image = Image.open(
            BytesIO(image_bytes)
        ).convert("RGB")

    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="Invalid image. Please upload a valid image file."
        )

    image = image.resize(
        IMAGE_SIZE,
        Image.Resampling.BILINEAR
    )

    image_array = np.asarray(
        image,
        dtype=np.float32
    )

    # Same preprocessing used during model training.
    image_array = tf.keras.applications.densenet.preprocess_input(
        image_array
    )

    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    return image_array

# =====================================================
# 6. ROOT ENDPOINT
# =====================================================

@app.get("/")
def home():

    return {
        "message": "MURA Bone X-ray Screening API",
        "status": "running",
        "model": "DenseNet121",
        "prediction_method": "Highest probability",
        "classes": ["Normal", "Abnormal"],
        "documentation": "/docs"
    }

# =====================================================
# 7. HEALTH CHECK ENDPOINT
# =====================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "model_name": config["model_name"],
        "prediction_method": "Highest probability"
    }

# =====================================================
# 8. PREDICTION ENDPOINT
# =====================================================

@app.post("/predict")
async def predict_xray(
    file: UploadFile = File(...)
):

    # Validate file extension.
    allowed_extensions = {
        ".jpg", ".jpeg", ".png", ".bmp"
    }

    extension = Path(file.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, JPEG, PNG, or BMP image."
        )

    # Read uploaded image.
    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(image_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB."
        )

    # Preprocess image.
    processed_image = preprocess_xray(image_bytes)

    # Generate model probability.
    prediction = model.predict(
        processed_image,
        verbose=0
    )

    abnormal_probability = float(prediction[0][0])

    if not np.isfinite(abnormal_probability):
        raise HTTPException(
            status_code=500,
            detail="Model generated an invalid prediction."
        )

    abnormal_probability = float(
        np.clip(abnormal_probability, 0.0, 1.0)
    )

    normal_probability = 1.0 - abnormal_probability

    # Select the class with the higher probability.
    if abnormal_probability > normal_probability:
        predicted_class = "Abnormal"
        confidence = abnormal_probability
    else:
        predicted_class = "Normal"
        confidence = normal_probability

    # Return prediction result.
    return {
        "success": True,
        "filename": file.filename,
        "prediction": predicted_class,
        "confidence": round(confidence * 100, 2),
        "probabilities": {
            "normal": round(normal_probability * 100, 2),
            "abnormal": round(abnormal_probability * 100, 2)
        },
        "model": "DenseNet121",
        "prediction_method": "Highest probability",
        "message": (
            "Research screening output only. "
            "This result is not a medical diagnosis."
        )
    }