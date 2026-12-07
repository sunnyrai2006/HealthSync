
import os
import requests

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# =====================================================
# 1. CONFIGURATION
# =====================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BASE_DIR, ".env"))

SPOONACULAR_API_KEY = os.getenv("SPOONACULAR_API_KEY")

SPOONACULAR_URL = "https://api.spoonacular.com/mealplanner/generate"


# =====================================================
# 2. FASTAPI APPLICATION
# =====================================================

app = FastAPI(
    title="HealthAI Meal Planner API",
    description="Personalized meal planning using Spoonacular.",
    version="2.0.0"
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
# 3. REQUEST MODEL
# =====================================================

class MealPlanRequest(BaseModel):

    user_id: str = Field(
        ...,
        min_length=1,
        max_length=100
    )

    diet_preference: str = "Vegetarian"

    health_goal: str = "Balanced nutrition"

    calories: int = Field(
        default=1800,
        ge=1000,
        le=4000
    )

    allergies: list[str] = Field(
        default_factory=list
    )

    days: int = Field(
        default=1,
        ge=1,
        le=7
    )


# =====================================================
# 4. CHECK API KEY
# =====================================================

def validate_api_key():

    if not SPOONACULAR_API_KEY:

        raise HTTPException(
            status_code=500,
            detail="Spoonacular API key is missing. Check Backend/.env."
        )


# =====================================================
# 5. DIET MAPPING
# =====================================================

def get_diet(preference):

    diet = preference.strip().lower()

    supported_diets = {
        "vegetarian": "vegetarian",
        "vegan": "vegan",
        "pescetarian": "pescetarian",
        "paleo": "paleo",
        "primal": "primal",
        "low fodmap": "low fodmap",
        "whole30": "whole30"
    }

    if diet in ["non-vegetarian", "non vegetarian"]:
        return None

    if diet in supported_diets:
        return supported_diets[diet]

    raise HTTPException(
        status_code=400,
        detail="Unsupported diet preference."
    )


# =====================================================
# 6. VALIDATE ALLERGIES
# =====================================================

def get_exclusions(allergies):

    exclusions = []

    for allergy in allergies:

        value = allergy.strip()

        if not value:
            continue

        if len(value) > 60:
            raise HTTPException(
                status_code=400,
                detail="An exclusion name is too long."
            )

        if value not in exclusions:
            exclusions.append(value)

    return ", ".join(exclusions)


# =====================================================
# 7. ROOT ENDPOINT
# =====================================================

@app.get("/")
def home():

    return {
        "success": True,
        "message": "HealthAI Spoonacular Meal Planner API",
        "status": "running",
        "service": "Spoonacular",
        "documentation": "/docs"
    }


# =====================================================
# 8. HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "Spoonacular",
        "api_key_configured": bool(SPOONACULAR_API_KEY)
    }


# =====================================================
# 9. GENERATE MEAL PLAN
# =====================================================

@app.post("/meal-plan/generate")
def generate_meal_plan(data: MealPlanRequest):

    validate_api_key()

    diet = get_diet(data.diet_preference)

    exclusions = get_exclusions(data.allergies)

    # Spoonacular accepts day or week.
    time_frame = "week" if data.days > 1 else "day"

    params = {
        "apiKey": SPOONACULAR_API_KEY,
        "timeFrame": time_frame,
        "targetCalories": data.calories
    }

    if diet:
        params["diet"] = diet

    if exclusions:
        params["exclude"] = exclusions

    try:

        response = requests.get(
            SPOONACULAR_URL,
            params=params,
            timeout=45
        )

        if response.status_code == 401:

            raise HTTPException(
                status_code=401,
                detail="Spoonacular rejected the API key."
            )

        if response.status_code == 402:

            raise HTTPException(
                status_code=402,
                detail=(
                    "Spoonacular daily API quota has been exhausted "
                    "or the subscription does not allow this request."
                )
            )

        if response.status_code == 429:

            raise HTTPException(
                status_code=429,
                detail="Spoonacular request rate limit reached."
            )

        response.raise_for_status()

        result = response.json()

    except HTTPException:
        raise

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="Spoonacular request timed out."
        )

    except requests.exceptions.HTTPError as error:

        print("Spoonacular HTTP error:", error)

        if error.response is not None:
            print("Spoonacular response:", error.response.text)

        raise HTTPException(
            status_code=502,
            detail="Spoonacular could not generate the meal plan."
        )

    except requests.exceptions.RequestException as error:

        print("Spoonacular connection error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Spoonacular."
        )

    except ValueError:

        raise HTTPException(
            status_code=502,
            detail="Invalid response received from Spoonacular."
        )

    return {
        "success": True,
        "message": "Meal plan generated successfully.",
        "source": "Spoonacular",
        "requested_days": data.days,
        "requested_calories": data.calories,
        "diet_preference": data.diet_preference,
        "health_goal": data.health_goal,
        "meal_plan": result
    }


# =====================================================
# 10. RUN SERVER
# =====================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "meal_plan_api:app",
        host="127.0.0.1",
        port=8008,
        reload=False
    )
