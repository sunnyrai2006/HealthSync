
import os
import joblib
import pandas as pd

# =====================================================
# 1. PATHS AND MODEL CONFIGURATION
# =====================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "trained_models")

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "diabetes_xgb_tuned.pkl"
)

INFO_PATH = os.path.join(
    MODEL_DIR,
    "diabetes_xgb_tuned_optimized_info.pkl"
)

# =====================================================
# 2. LOAD MODEL AND CONFIGURATION
# =====================================================

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

if not os.path.exists(INFO_PATH):
    raise FileNotFoundError(f"Model information not found: {INFO_PATH}")

model = joblib.load(MODEL_PATH)
model_info = joblib.load(INFO_PATH)

THRESHOLD = float(model_info["optimized_threshold"])

FEATURES = model_info["features"]

print("Diabetes model loaded successfully!")
print("Selected threshold:", THRESHOLD)
print("Number of features:", len(FEATURES))


# =====================================================
# 3. INPUT VALIDATION
# =====================================================

def validate_input(input_data):

    if not isinstance(input_data, dict):
        raise TypeError("Input must be a Python dictionary.")

    missing_features = [
        feature for feature in FEATURES
        if feature not in input_data
    ]

    extra_features = [
        feature for feature in input_data
        if feature not in FEATURES
    ]

    if missing_features:
        raise ValueError(
            f"Missing features: {missing_features}"
        )

    if extra_features:
        raise ValueError(
            f"Unexpected features: {extra_features}"
        )

    # Maintain the exact feature order used during training
    input_df = pd.DataFrame(
        [[input_data[feature] for feature in FEATURES]],
        columns=FEATURES
    )

    # Check that every input is numeric
    for feature in FEATURES:
        input_df[feature] = pd.to_numeric(
            input_df[feature],
            errors="raise"
        )

    if input_df.isnull().any().any():
        raise ValueError("Input contains missing values.")

    if not all(
        pd.api.types.is_numeric_dtype(input_df[col])
        for col in input_df.columns
    ):
        raise ValueError("All input features must be numeric.")

    return input_df


# =====================================================
# 4. DIABETES PREDICTION FUNCTION
# =====================================================

def predict_diabetes(input_data):

    input_df = validate_input(input_data)

    # Predict probability of positive class
    probability = float(
        model.predict_proba(input_df)[0][1]
    )

    # Apply optimised threshold
    prediction = int(probability >= THRESHOLD)

    if prediction == 1:
        result = "Elevated diabetes screening risk"
    else:
        result = "Lower diabetes screening risk"

    return {
        "prediction": prediction,
        "probability": round(probability, 4),
        "threshold": round(THRESHOLD, 4),
        "result": result,
        "disclaimer": (
            "This is an AI-based screening estimate, "
            "not a medical diagnosis. Consult a qualified "
            "healthcare professional for clinical assessment."
        )
    }


# =====================================================
# 5. SAMPLE TEST
# =====================================================

if __name__ == "__main__":

    sample_patient = {
        "HighBP": 1,
        "HighChol": 1,
        "CholCheck": 1,
        "BMI": 28,
        "Smoker": 0,
        "Stroke": 0,
        "HeartDiseaseorAttack": 0,
        "PhysActivity": 1,
        "Fruits": 1,
        "Veggies": 1,
        "HvyAlcoholConsump": 0,
        "AnyHealthcare": 1,
        "NoDocbcCost": 0,
        "GenHlth": 3,
        "MentHlth": 2,
        "PhysHlth": 3,
        "DiffWalk": 0,
        "Sex": 1,
        "Age": 8,
        "Education": 5,
        "Income": 6
    }

    print("\n========== DIABETES SCREENING ==========")

    result = predict_diabetes(sample_patient)

    for key, value in result.items():
        print(f"{key}: {value}")
