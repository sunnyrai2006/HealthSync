import joblib
import pandas as pd

from pathlib import Path
from typing import Optional, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# ==========================================
# CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "kidney_model" / "ckd_svm_bundle.joblib"

app = FastAPI(
    title="Kidney Disease Screening API",
    description="AI-based Chronic Kidney Disease screening using SVM",
    version="1.0.0"
)


# ==========================================
# CORS CONFIGURATION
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
# LOAD MODEL
# ==========================================

print("Loading kidney model bundle...")

try:
    bundle = joblib.load(MODEL_PATH)

    model = bundle["model"]
    threshold = float(bundle["threshold"])

    feature_names = bundle["feature_names"]
    numeric_features = bundle["numeric_features"]
    categorical_features = bundle["categorical_features"]

    positive_label = bundle["positive_label"]
    negative_label = bundle["negative_label"]

    # Find positive class index
    classes = list(model.classes_)
    positive_index = classes.index(positive_label)

    if not hasattr(model, "predict_proba"):
        raise ValueError(
            "Model does not support predict_proba(). "
            "Cannot apply the saved probability threshold."
        )

    print("Kidney model loaded successfully!")
    print("Features:", len(feature_names))
    print("Threshold:", threshold)
    print("Classes:", classes)

except Exception as e:
    raise RuntimeError(f"Failed to load kidney model: {e}")


# ==========================================
# REQUEST SCHEMA
# ==========================================

class KidneyInput(BaseModel):

    # Numerical features
    age: Optional[float] = None
    bp: Optional[float] = None
    bgr: Optional[float] = None
    bu: Optional[float] = None
    sc: Optional[float] = None
    sod: Optional[float] = None
    pot: Optional[float] = None
    hemo: Optional[float] = None
    pcv: Optional[float] = None
    wbcc: Optional[float] = None
    rbcc: Optional[float] = None

    # Categorical features
    sg: Any = None
    al: Any = None
    su: Any = None
    rbc: Any = None
    pc: Any = None
    pcc: Any = None
    ba: Any = None
    htn: Any = None
    dm: Any = None
    cad: Any = None
    appet: Any = None
    pe: Any = None
    ane: Any = None


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():

    return {
        "message": "Kidney Disease Screening API is running",
        "model": "SVM",
        "status": "active",
        "total_features": len(feature_names)
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "model_type": "SVM",
        "threshold": threshold,
        "features": len(feature_names)
    }


# ==========================================
# KIDNEY DISEASE PREDICTION
# ==========================================

@app.post("/predict")
def predict_kidney_disease(data: KidneyInput):

    try:

        # Convert request into dictionary
        input_data = data.model_dump()

        # Arrange features in original training order
        input_df = pd.DataFrame(
            [[input_data.get(feature) for feature in feature_names]],
            columns=feature_names
        )

        # Convert numerical features to numeric values
        for feature in numeric_features:
            input_df[feature] = pd.to_numeric(
                input_df[feature],
                errors="coerce"
            )

        # Keep categorical values as supplied
        for feature in categorical_features:
            input_df[feature] = input_df[feature].where(
                input_df[feature].notna(),
                None
            )

        # Get class probabilities
        probabilities = model.predict_proba(input_df)[0]

        # Probability of CKD
        ckd_probability = float(probabilities[positive_index])

        # Apply saved threshold
        if ckd_probability >= threshold:
            prediction = positive_label
            result = "CKD Detected"
        else:
            prediction = negative_label
            result = "No CKD Detected"

        return {
            "success": True,
            "prediction": prediction,
            "result": result,
            "ckd_probability": round(ckd_probability, 4),
            "ckd_probability_percent": round(
                ckd_probability * 100, 2
            ),
            "threshold": threshold,
            "model": "SVM",
            "message": (
                "This is an AI screening result, not a medical diagnosis. "
                "Consult a qualified healthcare professional."
            )
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Kidney prediction failed: {str(e)}"
        )
