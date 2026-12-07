
from pathlib import Path
from io import BytesIO

import numpy as np
import tensorflow as tf

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError


# ============================================================
# 1. CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR
    / "res_model"
    / "resnet50_patient_split_20k_best.keras"
)

IMG_SIZE = 224
THRESHOLD = 0.5
MAX_FILE_SIZE = 10 * 1024 * 1024

LABELS = [
    "Atelectasis",
    "Cardiomegaly",
    "Consolidation",
    "Edema",
    "Pleural Effusion"
]


# ============================================================
# 2. FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="Scanovya Respiratory API",
    description="Respiratory disease screening using ResNet50",
    version="1.0.0"
)


# ============================================================
# 3. CORS CONFIGURATION
# ============================================================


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



# ============================================================
# 4. LOAD MODEL
# ============================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Model not found: {MODEL_PATH}"
    )

print("Loading Respiratory Model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Respiratory Model Loaded Successfully!")

if tuple(model.input_shape[1:]) != (224, 224, 3):
    raise ValueError(
        f"Unexpected input shape: {model.input_shape}"
    )

if model.output_shape[-1] != len(LABELS):
    raise ValueError(
        f"Unexpected output shape: {model.output_shape}"
    )


# ============================================================
# 5. IMAGE PREPROCESSING
# Same as training script
# ============================================================

def preprocess_image(image_bytes):

    try:
        image = Image.open(
            BytesIO(image_bytes)
        ).convert("RGB")

    except (UnidentifiedImageError, OSError):
        raise ValueError(
            "Invalid image. Upload a valid JPG or PNG."
        )

    image_array = np.asarray(
        image,
        dtype=np.uint8
    )

    image_tensor = tf.convert_to_tensor(
        image_array,
        dtype=tf.float32
    )

    image_tensor = tf.image.resize(
        image_tensor,
        [IMG_SIZE, IMG_SIZE]
    )

    image_tensor = (
        tf.keras.applications.resnet50.preprocess_input(
            image_tensor
        )
    )

    image_tensor = tf.expand_dims(
        image_tensor,
        axis=0
    )

    return image_tensor


# ============================================================
# 6. HOME ROUTE
# ============================================================

@app.get("/")
def home():

    return {
        "success": True,
        "message": "Scanovya Respiratory API is running",
        "model": "ResNet50",
        "labels": LABELS
    }


# ============================================================
# 7. HEALTH CHECK
# ============================================================

@app.get("/health")
def health():

    return {
        "status": "OK",
        "model_loaded": model is not None
    }


# ============================================================
# 8. RESPIRATORY PREDICTION
# ============================================================

@app.post("/predict/respiratory")
async def predict_respiratory(
    image: UploadFile = File(...)
):

    allowed_content_types = {
        "image/jpeg",
        "image/png",
        "image/jpg"
    }

    if image.content_type not in allowed_content_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG and PNG images are supported."
        )

    try:

        image_bytes = await image.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty."
            )

        if len(image_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Image size must not exceed 10 MB."
            )

        processed_image = preprocess_image(
            image_bytes
        )

        probabilities = model.predict(
            processed_image,
            verbose=0
        )[0]

        predictions = []

        for label, probability in zip(
            LABELS,
            probabilities
        ):

            probability = float(
                np.clip(probability, 0.0, 1.0)
            )

            result = (
                "Positive"
                if probability >= THRESHOLD
                else "Negative"
            )

            predictions.append({
                "disease": label,

                "probability": round(
                    probability, 4
                ),

                "probability_percent": round(
                    probability * 100, 2
                ),

                "screening_result": result,

                "threshold": THRESHOLD
            })

        return {
            "success": True,

            "category": "respiratory",

            "model": "ResNet50",

            "predictions": predictions,

            "notice": (
                "Research screening output only. "
                "This is not a medical diagnosis."
            ),

            "limitations": (
                "Development evaluation showed very low "
                "specificity for Atelectasis at threshold 0.5."
            )
        }

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print("Prediction Error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Prediction failed. Check backend console."
        )

    finally:
        await image.close()


# ============================================================
# 9. RUN SERVER
# ============================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "respiratory_api:app",
        host="127.0.0.1",
        port=8002,
        reload=False
    )
