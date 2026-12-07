
import re
import requests

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware


# =====================================================
# 1. CONFIGURATION
# =====================================================

FDA_URL = "https://api.fda.gov/drug/label.json"

# =====================================================
# 2. CREATE FASTAPI APPLICATION
# =====================================================

app = FastAPI(
    title="HealthAI Medicine Information API",
    description="Medicine information retrieved from the FDA openFDA database.",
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
# 3. HELPER FUNCTIONS
# =====================================================

def get_text(data, field):
    """
    Extract readable text from FDA label fields.
    FDA fields are generally returned as lists.
    """

    value = data.get(field, [])

    if isinstance(value, list):
        return " ".join(
            str(item) for item in value if item
        )

    if isinstance(value, str):
        return value

    return ""


def get_openfda_value(data, field):
    """
    Extract harmonized medicine information.
    """

    openfda = data.get("openfda", {})
    value = openfda.get(field, [])

    if isinstance(value, list):
        return value[0] if value else ""

    return str(value) if value else ""


def search_fda(query):

    # Handle common India/UK spelling for acetaminophen.
    if query.lower() == "paracetamol":
        query = "acetaminophen"

    search_expression = (
        f'openfda.generic_name:"{query}" OR '
        f'openfda.brand_name:"{query}"'
    )

    try:
        response = requests.get(
            FDA_URL,
            params={
                "search": search_expression,
                "limit": 5
            },
            timeout=20
        )

        if response.status_code == 404:
            return []

        response.raise_for_status()

        data = response.json()

        return data.get("results", [])

    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=504,
            detail="FDA service timed out. Please try again."
        )

    except requests.exceptions.RequestException as error:
        print("FDA API error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to FDA medicine database."
        )


# =====================================================
# 4. ROOT ENDPOINT
# =====================================================

@app.get("/")
def home():

    return {
        "message": "HealthAI Medicine Information API",
        "status": "running",
        "source": "FDA openFDA",
        "endpoint": "/medicine/search?q=paracetamol",
        "documentation": "/docs"
    }


# =====================================================
# 5. HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "FDA Medicine Information"
    }


# =====================================================
# 6. MEDICINE SEARCH ENDPOINT
# =====================================================

@app.get("/medicine/search")
def medicine_search(
    q: str = Query(
        ...,
        min_length=2,
        max_length=80,
        description="Medicine name to search"
    )
):

    query = q.strip()

    # Only allow ordinary medicine-name characters.
    if not re.fullmatch(r"[a-zA-Z0-9\s\-]+", query):
        raise HTTPException(
            status_code=400,
            detail="Invalid medicine name."
        )

    raw_results = search_fda(query)

    if not raw_results:
        return {
            "success": True,
            "query": query,
            "count": 0,
            "results": [],
            "message": "No matching FDA medicine information was found."
        }

    results = []

    for item in raw_results:

        medicine = {
            "brand_name": get_openfda_value(
                item, "brand_name"
            ),

            "generic_name": get_openfda_value(
                item, "generic_name"
            ),

            "manufacturer": get_openfda_value(
                item, "manufacturer_name"
            ),

            "product_type": get_openfda_value(
                item, "product_type"
            ),

            "active_ingredient": get_text(
                item, "active_ingredient"
            ),

            "purpose": get_text(
                item, "purpose"
            ),

            "indications_and_usage": get_text(
                item, "indications_and_usage"
            ),

            "warnings": get_text(
                item, "warnings"
            ),

            "warnings_and_cautions": get_text(
                item, "warnings_and_cautions"
            ),

            "adverse_reactions": get_text(
                item, "adverse_reactions"
            ),

            "dosage_and_administration": get_text(
                item, "dosage_and_administration"
            ),

            "contraindications": get_text(
                item, "contraindications"
            ),

            "storage_and_handling": get_text(
                item, "storage_and_handling"
            )
        }

        results.append(medicine)

    return {
        "success": True,
        "query": query,
        "count": len(results),
        "results": results,
        "source": "FDA openFDA Drug Label Database",
        "disclaimer": (
            "Information is provided for educational reference only. "
            "It is not a substitute for professional medical advice."
        )
    }
