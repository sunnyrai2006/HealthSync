
from pathlib import Path
from typing import Optional
import json

import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ==========================================
# PATHS
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_DIR = BASE_DIR / "metabolic_model"

MODEL_PATH = MODEL_DIR / "metabolic_risk_model_70_15_15.joblib"
THRESHOLD_PATH = MODEL_DIR / "metabolic_threshold.json"


# ==========================================
# FEATURE ORDER
# Must match the training dataset exactly
# ==========================================

FEATURES = [
    "age",
    "gender",
    "ethnicity",
    "poverty_ratio",
    "education",
    "marital_status",
    "crp_mgl",
    "vigorous_work_activity",
    "moderate_work_activity",
    "vigorous_minutes_per_day",
    "vigorous_recreational",
    "moderate_rec_minutes",
    "calories",
    "carbs_g",
    "fat_g",
    "protein_g",
    "sodium_mg",
    "saturated_fat_g",
    "activity_score",
    "protein_ratio",
]


# ==========================================
# LOAD MODEL AND THRESHOLD
# ==========================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Metabolic model not found: {MODEL_PATH}"
    )

if not THRESHOLD_PATH.exists():
    raise FileNotFoundError(
        f"Metabolic threshold file not found: {THRESHOLD_PATH}"
    )

model = joblib.load(MODEL_PATH)

with open(THRESHOLD_PATH, "r") as file:
    threshold_data = json.load(file)

THRESHOLD = float(threshold_data["threshold"])

if not 0 <= THRESHOLD <= 1:
    raise ValueError("Invalid metabolic model threshold.")


# ==========================================
# FASTAPI APP
# ==========================================

app = FastAPI(
    title="Metabolic Risk Screening API",
    description=(
        "AI-based metabolic risk screening using "
        "a trained XGBoost model."
    ),
    version="1.0.0",
)


# ==========================================
# CORS
# ==========================================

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
# REQUEST SCHEMA
# All fields are optional to support
# missing values handled by the pipeline.
# ==========================================

class MetabolicData(BaseModel):

    age: Optional[float] = Field(None, ge=0)
    gender: Optional[float] = None
    ethnicity: Optional[float] = None
    poverty_ratio: Optional[float] = Field(None, ge=0)
    education: Optional[float] = None
    marital_status: Optional[float] = None

    crp_mgl: Optional[float] = Field(None, ge=0)

    vigorous_work_activity: Optional[float] = None
    moderate_work_activity: Optional[float] = None
    vigorous_minutes_per_day: Optional[float] = Field(None, ge=0)
    vigorous_recreational: Optional[float] = None
    moderate_rec_minutes: Optional[float] = Field(None, ge=0)

    calories: Optional[float] = Field(None, ge=0)
    carbs_g: Optional[float] = Field(None, ge=0)
    fat_g: Optional[float] = Field(None, ge=0)
    protein_g: Optional[float] = Field(None, ge=0)
    sodium_mg: Optional[float] = Field(None, ge=0)
    saturated_fat_g: Optional[float] = Field(None, ge=0)

    activity_score: Optional[float] = None
    protein_ratio: Optional[float] = Field(None, ge=0)


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():
    return {
        "success": True,
        "message": "Metabolic Risk Screening API is running",
        "model": "XGBoost",
        "threshold": THRESHOLD,
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health():
    return {
        "success": True,
        "status": "healthy",
        "model_loaded": model is not None,
        "threshold": THRESHOLD,
    }


# ==========================================
# METABOLIC PREDICTION
# ==========================================

@app.post("/predict")
def predict_metabolic(data: MetabolicData):

    try:
        input_data = data.model_dump()

        # Do not accept an entirely empty request.
        if all(value is None for value in input_data.values()):
            raise HTTPException(
                status_code=400,
                detail="Please provide at least one input feature."
            )

        # Keep the exact training feature order.
        input_df = pd.DataFrame(
            [[input_data[feature] for feature in FEATURES]],
            columns=FEATURES,
        )

        # Get probability for class 1 (At Risk).
        probabilities = model.predict_proba(input_df)

        risk_probability = float(probabilities[0][1])

        # Apply the saved validation threshold.
        prediction = int(risk_probability >= THRESHOLD)

        result = (
            "At Risk"
            if prediction == 1
            else "Healthy"
        )

        return {
            "success": True,
            "prediction": prediction,
            "result": result,
            "risk_probability": round(risk_probability, 4),
            "risk_probability_percent": round(
                risk_probability * 100, 2
            ),
            "threshold": THRESHOLD,
            "threshold_percent": round(THRESHOLD * 100, 2),
            "model": "XGBoost",
            "message": (
                "This is an experimental machine learning "
                "screening result, not a medical diagnosis. "
                "Consult a qualified healthcare professional."
            ),
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Metabolic prediction error:", str(error))

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}",
        )


# ==========================================
# RUN SERVER
# ==========================================

if __name__ == "__main__":
    import os
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8012)),
    )
