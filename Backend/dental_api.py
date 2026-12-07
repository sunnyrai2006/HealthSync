
from pathlib import Path
from io import BytesIO
import base64

import numpy as np
from PIL import Image, ImageDraw, UnidentifiedImageError

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO


# =====================================================
# 1. PROJECT CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "dental_model"

QUADRANT_MODEL_PATH = MODEL_DIR / "dental_quadrant.pt"
ENUMERATION_MODEL_PATH = MODEL_DIR / "dental_enumeration.pt"
DISEASE_MODEL_PATH = MODEL_DIR / "dental_disease_v2.pt"

CONFIDENCE = 0.25
IMAGE_SIZE = 640
MAX_FILE_SIZE = 10 * 1024 * 1024


# =====================================================
# 2. CLASS LABELS
# =====================================================

QUADRANT_LABELS = {
    0: "2",
    1: "1",
    2: "3",
    3: "4"
}

ENUMERATION_LABELS = {
    0: "1",
    1: "2",
    2: "3",
    3: "4",
    4: "5",
    5: "6",
    6: "7",
    7: "8"
}

DISEASE_LABELS = {
    0: "Impacted",
    1: "Caries",
    2: "Periapical Lesion",
    3: "Deep Caries"
}


# =====================================================
# 3. FASTAPI APPLICATION
# =====================================================

app = FastAPI(
    title="Dental X-ray Screening API",
    description=(
        "Research prototype using three YOLO models for "
        "dental quadrant, tooth enumeration, and "
        "dental disease detection."
    ),
    version="1.0.0"
)


# =====================================================
# 4. CORS CONFIGURATION
# =====================================================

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
# 5. CHECK AND LOAD MODELS
# =====================================================

MODEL_PATHS = {
    "quadrant": QUADRANT_MODEL_PATH,
    "enumeration": ENUMERATION_MODEL_PATH,
    "disease": DISEASE_MODEL_PATH
}

for model_name, model_path in MODEL_PATHS.items():
    if not model_path.exists():
        raise FileNotFoundError(
            f"{model_name} model not found: {model_path}"
        )

print("Loading Dental YOLO models...")

quadrant_model = YOLO(QUADRANT_MODEL_PATH)
enumeration_model = YOLO(ENUMERATION_MODEL_PATH)
disease_model = YOLO(DISEASE_MODEL_PATH)

print("All three Dental models loaded successfully!")

print("quadrant:", QUADRANT_LABELS)
print("enumeration:", ENUMERATION_LABELS)
print("disease:", DISEASE_LABELS)


# =====================================================
# 6. IMAGE VALIDATION
# =====================================================

def load_image(image_bytes):

    try:
        image = Image.open(
            BytesIO(image_bytes)
        ).convert("RGB")

        return image

    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="Invalid image. Please upload a valid X-ray image."
        )


# =====================================================
# 7. RUN YOLO MODEL
# =====================================================

def run_model(model, image, labels):

    results = model.predict(
        source=image,
        imgsz=IMAGE_SIZE,
        conf=CONFIDENCE,
        device="cpu",
        verbose=False
    )

    detections = []

    if not results:
        return detections

    result = results[0]

    if result.boxes is None:
        return detections

    for box in result.boxes:

        class_id = int(box.cls[0].item())
        confidence = float(box.conf[0].item())

        coordinates = box.xyxy[0].cpu().numpy()

        x1, y1, x2, y2 = [
            round(float(value), 2)
            for value in coordinates
        ]

        detections.append({
            "class_id": class_id,
            "class_name": labels.get(
                class_id,
                f"Unknown ({class_id})"
            ),
            "confidence": round(confidence * 100, 2),
            "bbox": {
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2
            }
        })

    return detections


# =====================================================
# 8. CREATE DISEASE-ONLY ANNOTATED IMAGE
# =====================================================

def create_annotated_image(image, disease_detections):

    annotated = image.copy()
    draw = ImageDraw.Draw(annotated)

    # Draw only dental disease detections
    for detection in disease_detections:

        bbox = detection["bbox"]

        x1 = bbox["x1"]
        y1 = bbox["y1"]
        x2 = bbox["x2"]
        y2 = bbox["y2"]

        label = (
            f'{detection["class_name"]} '
            f'{detection["confidence"]:.1f}%'
        )

        # Red bounding box for disease findings
        draw.rectangle(
            [x1, y1, x2, y2],
            outline="red",
            width=4
        )

        draw.text(
            (x1, max(0, y1 - 20)),
            label,
            fill="red"
        )

    buffer = BytesIO()

    annotated.save(
        buffer,
        format="JPEG",
        quality=85
    )

    encoded_image = base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    return f"data:image/jpeg;base64,{encoded_image}"


# =====================================================
# 9. HOME ENDPOINT
# =====================================================

@app.get("/")
def home():

    return {
        "success": True,
        "message": "Dental X-ray Screening API is running",
        "models": [
            "YOLO Dental Quadrant",
            "YOLO Dental Enumeration",
            "YOLO Dental Disease V2"
        ],
        "status": "loaded",
        "documentation": "/docs"
    }


# =====================================================
# 10. HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "success": True,
        "status": "healthy",
        "models_loaded": {
            "quadrant": quadrant_model is not None,
            "enumeration": enumeration_model is not None,
            "disease": disease_model is not None
        }
    }


# =====================================================
# 11. DENTAL PREDICTION ENDPOINT
# =====================================================

@app.post("/predict/dental")
async def predict_dental(
    file: UploadFile = File(...)
):

    allowed_extensions = {
        ".jpg", ".jpeg", ".png", ".bmp", ".webp"
    }

    extension = Path(file.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, JPEG, PNG, BMP, or WEBP image."
        )

    try:

        image_bytes = await file.read()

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

        image = load_image(image_bytes)

        width, height = image.size

        # Run all three models
        quadrant_detections = run_model(
            quadrant_model,
            image,
            QUADRANT_LABELS
        )

        enumeration_detections = run_model(
            enumeration_model,
            image,
            ENUMERATION_LABELS
        )

        disease_detections = run_model(
            disease_model,
            image,
            DISEASE_LABELS
        )

        # Count disease detections only
        total_detections = len(disease_detections)

        # Generate disease-only annotated image
        annotated_image = create_annotated_image(
            image,
            disease_detections
        )

        return {
            "success": True,

            "filename": file.filename,

            "image_dimensions": {
                "width": width,
                "height": height
            },

            "total_detections": total_detections,

            "summary": {
                "quadrant": len(quadrant_detections),
                "enumeration": len(enumeration_detections),
                "disease": len(disease_detections)
            },

            "detections": {
                "quadrant": quadrant_detections,
                "enumeration": enumeration_detections,
                "disease": disease_detections
            },

            "annotated_image": annotated_image,

            "models": {
                "quadrant": "YOLO Dental Quadrant",
                "enumeration": "YOLO Dental Enumeration",
                "disease": "YOLO Dental Disease V2"
            },

            "confidence_thresholds": {
                "quadrant": CONFIDENCE,
                "enumeration": CONFIDENCE,
                "disease": CONFIDENCE
            },

            "message": (
                "Research screening output only. "
                "These predictions are not a medical diagnosis."
            )
        }

    except HTTPException:
        raise

    except Exception as error:

        print("Dental prediction error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Dental prediction failed. Check backend logs."
        )

    finally:
        await file.close()


# =====================================================
# 12. RUN SERVER
# =====================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "dental_api:app",
        host="127.0.0.1",
        port=8004,
        reload=False
    )
