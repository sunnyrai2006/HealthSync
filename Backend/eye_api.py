from pathlib import Path
from io import BytesIO
import numpy as np
import tensorflow as tf
from PIL import Image, ImageOps, UnidentifiedImageError
from fastapi import (
    FastAPI,
    File,
    HTTPException,
    UploadFile
)

from fastapi.middleware.cors import CORSMiddleware


# ==================================================
# 1. PATHS AND CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR
    / "eye_model"
    / "Eye_model_EfficientNetB0_v2.keras"
)

CONFIG_PATH = (
    BASE_DIR
    / "eye_model"
    / "eye_efficientnet_v2_config.json"
)

IMAGE_SIZE = (128, 128)

THRESHOLD = 0.50

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# ==================================================
# 2. EYE DISEASE LABELS
# ==================================================

LABELS = {
    "N": "Normal",
    "D": "Diabetic Retinopathy",
    "G": "Glaucoma",
    "C": "Cataract",
    "A": "Age-related Macular Degeneration",
    "H": "Hypertensive Retinopathy",
    "M": "Myopia",
    "O": "Other Retinal Conditions"
}


# ==================================================
# 3. INITIALIZE FASTAPI
# ==================================================

app = FastAPI(
    title="Eye Disease Screening API",
    description="EfficientNetB0-based eye screening model",
    version="1.0.0"
)


# ==================================================
# 4. CORS CONFIGURATION
# ==================================================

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


# ==================================================
# 5. LOAD TRAINED EYE MODEL
# ==================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Eye model not found: {MODEL_PATH}"
    )

eye_model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("-----------------------------------")
print("Eye EfficientNetB0 loaded!")
print(f"Model path: {MODEL_PATH}")
print(f"Input shape: {eye_model.input_shape}")
print(f"Output shape: {eye_model.output_shape}")
print("-----------------------------------")


# ==================================================
# 6. IMAGE PREPROCESSING
# ==================================================

def preprocess_image(image: Image.Image):

    # Correct image orientation
    image = ImageOps.exif_transpose(image)

    # Convert to RGB
    image = image.convert("RGB")

    # Resize image
    image = image.resize(
        IMAGE_SIZE,
        Image.Resampling.LANCZOS
    )

    # Convert image into NumPy array
    image_array = np.asarray(
        image,
        dtype=np.float32
    )

    # Add batch dimension
    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    # No additional /255 scaling:
    # The training pipeline used EfficientNet's
    # internal input rescaling.

    return image_array


# ==================================================
# 7. HOME ROUTE
# ==================================================

@app.get("/")
def home():

    return {
        "message": "Eye Disease Screening API is running",
        "model": "EfficientNetB0",
        "status": "loaded"
    }


# ==================================================
# 8. HEALTH CHECK
# ==================================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "eye_model_loaded": eye_model is not None,
        "model_name": "EfficientNetB0"
    }


# ==================================================
# 9. EYE MODEL INFORMATION
# ==================================================

@app.get("/eye/info")
def eye_info():

    return {
        "model": "EfficientNetB0",
        "input_size": "128x128x3",
        "output_classes": len(LABELS),
        "labels": LABELS,
        "threshold": THRESHOLD
    }


# ==================================================
# 10. EYE PREDICTION API
# ==================================================

@app.post("/predict/eye")
async def predict_eye(
    file: UploadFile = File(...)
):

    # Read uploaded file
    contents = await file.read()

    # Check empty file
    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty."
        )

    # Check file size
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Image size must not exceed 10 MB."
        )

    try:

        # Open uploaded image
        image = Image.open(
            BytesIO(contents)
        )

        # Verify image format
        if image.format not in ["JPEG", "PNG", "WEBP"]:
            raise HTTPException(
                status_code=400,
                detail="Only JPEG, PNG and WEBP images are supported."
            )

        # Preprocess image
        processed_image = preprocess_image(image)

        # Generate predictions
        predictions = eye_model.predict(
            processed_image,
            verbose=0
        )[0]

        # Verify output count
        if len(predictions) != len(LABELS):
            raise HTTPException(
                status_code=500,
                detail="Unexpected model output count."
            )

        # Prepare prediction results
        results = []

        for index, (code, name) in enumerate(LABELS.items()):

            probability = float(predictions[index])

            results.append({

                "code": code,

                "condition": name,

                "probability": round(
                    probability, 4
                ),

                "percentage": round(
                    probability * 100, 2
                ),

                "positive": probability >= THRESHOLD

            })

        # Sort by highest probability
        results.sort(
            key=lambda item: item["probability"],
            reverse=True
        )

        # Positive predictions excluding Normal
        detected_conditions = [
            item
            for item in results
            if item["positive"] and item["code"] != "N"
        ]

        # Prepare response
        return {

            "success": True,

            "filename": file.filename,

            "model": "EfficientNetB0",

            "threshold": THRESHOLD,

            "screening_results": results,

            "positive_predictions": detected_conditions,

            "note": (
                "Research screening predictions only. "
                "These results are not a medical diagnosis."
            )

        }

    except UnidentifiedImageError:

        raise HTTPException(
            status_code=400,
            detail="Invalid image file."
        )

    except HTTPException:

        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )

    finally:

        await file.close()
