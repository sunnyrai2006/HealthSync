
from pathlib import Path

import joblib
import pandas as pd

from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field


# ==========================================
# 1. LOAD TRAINED MODEL
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "liver_model" / "liver_pipeline.pkl"

if not MODEL_PATH.exists():
    raise RuntimeError(
        f"Model not found: {MODEL_PATH}. "
        "Run training/train_model.py first."
    )

model = joblib.load(MODEL_PATH)


# ==========================================
# 2. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Liver Disease Prediction API",
    description="ML-based ILPD prediction API",
    version="1.0.0"
)


# ==========================================
# 3. CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Development only
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# 4. INPUT VALIDATION
# ==========================================

class PatientData(BaseModel):

    Age: int = Field(ge=1, le=120)

    Gender: Literal["Male", "Female"]

    TB: float = Field(ge=0)
    DB: float = Field(ge=0)

    Alkphos: float = Field(ge=0)
    Sgpt: float = Field(ge=0)
    Sgot: float = Field(ge=0)

    TP: float = Field(ge=0)
    ALB: float = Field(ge=0)

    AG_Ratio: float = Field(ge=0)


# ==========================================
# 5. HOME ROUTE
# ==========================================

@app.get("/")
def home():

    return {
        "message": "Liver Disease Prediction API",
        "status": "Running"
    }


# ==========================================
# 6. HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None
    }


# ==========================================
# 7. PREDICTION ENDPOINT
# ==========================================

@app.post("/predict")
def predict(data: PatientData):

    try:

        input_data = pd.DataFrame(
            [data.model_dump()],
            columns=[
                "Age",
                "Gender",
                "TB",
                "DB",
                "Alkphos",
                "Sgpt",
                "Sgot",
                "TP",
                "ALB",
                "AG_Ratio"
            ]
        )

        prediction = int(model.predict(input_data)[0])

        probabilities = model.predict_proba(input_data)[0]

        disease_probability = float(
            probabilities[list(model.classes_).index(1)]
        )

        result = (
            "Liver Disease"
            if prediction == 1
            else "No Liver Disease"
        )

        return {
            "prediction": prediction,
            "result": result,
            "disease_probability": round(
                disease_probability * 100, 2
            ),
            "model_status": "success",
            "disclaimer": (
                "This is an experimental machine learning "
                "prediction, not a medical diagnosis."
            )
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
if __name__ == "__main__":
    import os
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8011)),
    )