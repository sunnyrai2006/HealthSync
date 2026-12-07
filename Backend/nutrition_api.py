
import os
import requests

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware


# =====================================================
# 1. CONFIGURATION
# =====================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BASE_DIR, ".env"))

FDC_API_KEY = os.getenv("FDC_API_KEY")

FDC_BASE_URL = "https://api.nal.usda.gov/fdc/v1"


# =====================================================
# 2. FASTAPI APPLICATION
# =====================================================

app = FastAPI(
    title="HealthAI Nutrition API",
    description="Food nutrition information from USDA FoodData Central.",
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
# 3. API KEY VALIDATION
# =====================================================

def validate_api_key():

    if not FDC_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="USDA API key is missing. Configure FDC_API_KEY in Backend/.env."
        )


# =====================================================
# 4. USDA ERROR HANDLING
# =====================================================

def handle_usda_error(error):

    print("USDA API error:", str(error))

    if error.response is not None:

        print("USDA status code:", error.response.status_code)
        print("USDA response:", error.response.text)

        if error.response.status_code == 401:
            raise HTTPException(
                status_code=401,
                detail="USDA API key is invalid or unauthorized."
            )

        if error.response.status_code == 403:
            raise HTTPException(
                status_code=403,
                detail="USDA API access is forbidden. Check your API key."
            )

        if error.response.status_code == 404:
            raise HTTPException(
                status_code=404,
                detail="Requested food information was not found."
            )

        if error.response.status_code == 429:
            raise HTTPException(
                status_code=429,
                detail="USDA API request limit reached. Try again later."
            )

    raise HTTPException(
        status_code=502,
        detail="USDA FoodData Central could not process the request."
    )


# =====================================================
# 5. NUTRIENT EXTRACTION
# =====================================================

def extract_nutrients(food_nutrients):

    nutrient_map = {
        "Energy": "calories",
        "Protein": "protein",
        "Carbohydrate, by difference": "carbohydrates",
        "Total lipid (fat)": "fat",
        "Fiber, total dietary": "fiber",
        "Sugars, total including NLEA": "sugar",
        "Sodium, Na": "sodium",
        "Cholesterol": "cholesterol",
        "Potassium": "potassium",
        "Calcium, Ca": "calcium",
        "Iron, Fe": "iron",
        "Vitamin C, total ascorbic acid": "vitamin_c"
    }

    nutrients = {}

    for item in food_nutrients:

        nutrient_name = item.get("nutrientName", "")
        key = nutrient_map.get(nutrient_name)

        if key:

            nutrients[key] = {
                "value": item.get("value"),
                "unit": item.get("unitName", "")
            }

    return nutrients


# =====================================================
# 6. ROOT ENDPOINT
# =====================================================

@app.get("/")
def home():

    return {
        "success": True,
        "message": "HealthAI USDA Nutrition API",
        "status": "running",
        "source": "USDA FoodData Central",
        "endpoints": {
            "search": "/nutrition/search?q=banana",
            "details": "/nutrition/food/{fdc_id}",
            "health": "/health",
            "documentation": "/docs"
        }
    }


# =====================================================
# 7. HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "USDA FoodData Central",
        "api_key_configured": bool(FDC_API_KEY)
    }


# =====================================================
# 8. FOOD SEARCH
# =====================================================

@app.get("/nutrition/search")
def search_food(
    q: str = Query(
        ...,
        min_length=2,
        max_length=100,
        description="Food name to search"
    )
):

    validate_api_key()

    query = q.strip()

    if not query:
        raise HTTPException(
            status_code=400,
            detail="Please enter a food name."
        )

    try:

        response = requests.get(
            f"{FDC_BASE_URL}/foods/search",
            params={
                "api_key": FDC_API_KEY,
                "query": query,
                "pageSize": 10,
                "pageNumber": 1
            },
            timeout=25
        )

        response.raise_for_status()

        data = response.json()

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="USDA service timed out. Please try again."
        )

    except requests.exceptions.RequestException as error:

        handle_usda_error(error)

    except ValueError:

        raise HTTPException(
            status_code=502,
            detail="Invalid response received from USDA."
        )

    results = []

    for food in data.get("foods", []):

        results.append({

            "fdc_id": food.get("fdcId"),

            "description": food.get("description", ""),

            "data_type": food.get("dataType", ""),

            "brand_owner": food.get("brandOwner", ""),

            "ingredients": food.get("ingredients", ""),

            "serving_size": food.get("servingSize"),

            "serving_size_unit": food.get("servingSizeUnit", ""),

            "nutrients": extract_nutrients(
                food.get("foodNutrients", [])
            )

        })

    return {
        "success": True,
        "query": query,
        "count": len(results),
        "results": results,
        "source": "USDA FoodData Central"
    }


# =====================================================
# 9. FOOD DETAILS
# =====================================================

@app.get("/nutrition/food/{fdc_id}")
def food_details(fdc_id: int):

    validate_api_key()

    try:

        response = requests.get(
            f"{FDC_BASE_URL}/food/{fdc_id}",
            params={
                "api_key": FDC_API_KEY
            },
            timeout=25
        )

        response.raise_for_status()

        food = response.json()

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="USDA service timed out. Please try again."
        )

    except requests.exceptions.RequestException as error:

        handle_usda_error(error)

    except ValueError:

        raise HTTPException(
            status_code=502,
            detail="Invalid food details received from USDA."
        )

    nutrient_list = []

    for item in food.get("foodNutrients", []):

        nutrient = item.get("nutrient", {})

        nutrient_list.append({

            "name": nutrient.get("name", ""),

            "amount": item.get("amount"),

            "unit": nutrient.get("unitName", "")

        })

    return {

        "success": True,

        "fdc_id": food.get("fdcId"),

        "description": food.get("description", ""),

        "data_type": food.get("dataType", ""),

        "serving_size": food.get("servingSize"),

        "serving_size_unit": food.get("servingSizeUnit", ""),

        "food_nutrients": nutrient_list,

        "source": "USDA FoodData Central"

    }


# =====================================================
# 10. RUN SERVER
# =====================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "nutrition_api:app",
        host="127.0.0.1",
        port=8007,
        reload=False
    )
