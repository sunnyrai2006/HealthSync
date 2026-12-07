
import joblib
import numpy as np
import pandas as pd

from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict


# =====================================================
# 1. PATH CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_DIR = BASE_DIR / "diabetic_model"

MODEL_PATH = MODEL_DIR / "diabetes_xgb_tuned.pkl"

INFO_PATH = MODEL_DIR / "diabetes_xgb_tuned_optimized_info.pkl"


# =====================================================
# 2. LOAD MODEL AND INFORMATION
# =====================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Diabetes model not found: {MODEL_PATH}")

if not INFO_PATH.exists():
    raise FileNotFoundError(f"Model information not found: {INFO_PATH}")

model = joblib.load(MODEL_PATH)
model_info = joblib.load(INFO_PATH)

THRESHOLD = float(model_info["optimized_threshold"])

# Exact feature order used during diabetes model training
FEATURES = [
    "HighBP",
    "HighChol",
    "CholCheck",
    "BMI",
    "Smoker",
    "Stroke",
    "HeartDiseaseorAttack",
    "PhysActivity",
    "Fruits",
    "Veggies",
    "HvyAlcoholConsump",
    "AnyHealthcare",
    "NoDocbcCost",
    "GenHlth",
    "MentHlth",
    "PhysHlth",
    "DiffWalk",
    "Sex",
    "Age",
    "Education",
    "Income"
]


# =====================================================
# 3. INITIALIZE FASTAPI
# =====================================================

app = FastAPI(
    title="Diabetes Screening API",
    description="AI-based diabetes screening using Tuned XGBoost",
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
# 5. REQUEST MODEL
# =====================================================

class DiabetesInput(BaseModel):

    model_config = ConfigDict(extra="forbid")

    HighBP: float
    HighChol: float
    CholCheck: float
    BMI: float
    Smoker: float
    Stroke: float
    HeartDiseaseorAttack: float
    PhysActivity: float
    Fruits: float
    Veggies: float
    HvyAlcoholConsump: float
    AnyHealthcare: float
    NoDocbcCost: float
    GenHlth: float
    MentHlth: float
    PhysHlth: float
    DiffWalk: float
    Sex: float
    Age: float
    Education: float
    Income: float


# =====================================================
# 6. INPUT VALIDATION
# =====================================================

def validate_patient_data(patient_data):

    input_data = patient_data.model_dump()

    input_df = pd.DataFrame(
        [[input_data[feature] for feature in FEATURES]],
        columns=FEATURES
    )

    values = input_df.to_numpy(dtype=float)

    if not np.isfinite(values).all():
        raise ValueError("Input contains invalid numeric values.")

    # Validate binary features
    binary_features = [
        "HighBP",
        "HighChol",
        "CholCheck",
        "Smoker",
        "Stroke",
        "HeartDiseaseorAttack",
        "PhysActivity",
        "Fruits",
        "Veggies",
        "HvyAlcoholConsump",
        "AnyHealthcare",
        "NoDocbcCost",
        "DiffWalk",
        "Sex"
    ]

    for feature in binary_features:
        value = input_data[feature]

        if value not in [0, 1]:
            raise ValueError(
                f"{feature} must be either 0 or 1."
            )

    # Validate BMI
    if not 12 <= input_data["BMI"] <= 98:
        raise ValueError("BMI must be between 12 and 98.")

    # Validate general health: 1 to 5
    if input_data["GenHlth"] not in [1, 2, 3, 4, 5]:
        raise ValueError("GenHlth must be between 1 and 5.")

    # Validate mentally unhealthy days
    if not 0 <= input_data["MentHlth"] <= 30:
        raise ValueError("MentHlth must be between 0 and 30.")

    # Validate physically unhealthy days
    if not 0 <= input_data["PhysHlth"] <= 30:
        raise ValueError("PhysHlth must be between 0 and 30.")

    # Validate age category: 1 to 13
    if not 1 <= input_data["Age"] <= 13:
        raise ValueError("Age must be between 1 and 13.")

    # Validate education category: 1 to 6
    if not 1 <= input_data["Education"] <= 6:
        raise ValueError("Education must be between 1 and 6.")

    # Validate income category: 1 to 8
    if not 1 <= input_data["Income"] <= 8:
        raise ValueError("Income must be between 1 and 8.")

    return input_df


# =====================================================
# 7. HOME ROUTE
# =====================================================

@app.get("/")
def home():

    return {
        "success": True,
        "message": "Diabetes Screening API is running",
        "model": "Tuned XGBoost",
        "version": "1.0.0"
    }


# =====================================================
# 8. HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "success": True,
        "status": "healthy",
        "model_loaded": True,
        "model": "Tuned XGBoost",
        "threshold": THRESHOLD
    }


# =====================================================
# 9. DIABETES MODEL INFORMATION
# =====================================================

@app.get("/diabetes/info")
def diabetes_info():

    return {
        "success": True,
        "disease": "Diabetes",
        "model": "Tuned XGBoost",
        "number_of_features": len(FEATURES),
        "features": FEATURES,
        "threshold": THRESHOLD
    }


# =====================================================
# 10. DIABETES PREDICTION
# =====================================================

@app.post("/predict/diabetes")
def predict_diabetes(patient_data: DiabetesInput):

    try:

        # Validate and arrange input features
        input_df = validate_patient_data(patient_data)

        # Predict probability
        probability = float(
            model.predict_proba(input_df)[0][1]
        )

        # Apply optimized threshold
        prediction = int(probability >= THRESHOLD)

        percentage = round(probability * 100, 2)

        if prediction == 1:
            result = "Elevated diabetes screening risk"
        else:
            result = "Lower diabetes screening risk"

        return {
            "success": True,
            "category": "Diabetes",
            "model": "Tuned XGBoost",

            "prediction": {
                "class": prediction,
                "probability": round(probability, 4),
                "percentage": percentage,
                "result": result,
                "threshold": round(THRESHOLD, 4)
            },

            "notice": (
                "This AI-generated result is a screening estimate, "
                "not a medical diagnosis."
            ),

            "limitations": (
                "The model was trained using self-reported BRFSS "
                "health indicators. Clinical assessment is required "
                "for diagnosis."
            )
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Diabetes prediction failed. Check backend logs."
        )


# =====================================================
# 11. RUN SERVER
# =====================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "diabetes_api:app",
        host="0.0.0.0",
        port=8003,
        reload=True
    )
