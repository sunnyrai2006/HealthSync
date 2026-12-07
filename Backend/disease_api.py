
import re
import html
import requests

from xml.etree import ElementTree

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware


# =====================================================
# 1. CONFIGURATION
# =====================================================

MEDLINEPLUS_URL = "https://wsearch.nlm.nih.gov/ws/query"


# =====================================================
# 2. FASTAPI APPLICATION
# =====================================================

app = FastAPI(
    title="HealthAI Disease Information API",
    description="Health information retrieved from MedlinePlus.",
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

def clean_html(text):
    """
    Convert MedlinePlus HTML content into readable text.
    """

    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.I)
    text = re.sub(r"</p\s*>", "\n\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)

    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def get_content(document, field):
    """
    Extract a named content field from an XML document.
    """

    values = []

    for content in document.findall("content"):

        if content.attrib.get("name", "").lower() == field.lower():

            value = "".join(content.itertext()).strip()

            if value:
                values.append(clean_html(value))

    return values


# =====================================================
# 4. ROOT ENDPOINT
# =====================================================

@app.get("/")
def home():

    return {
        "message": "HealthAI Disease Information API",
        "status": "running",
        "source": "MedlinePlus",
        "endpoint": "/disease/search?q=diabetes",
        "documentation": "/docs"
    }


# =====================================================
# 5. HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "MedlinePlus Disease Information"
    }


# =====================================================
# 6. DISEASE SEARCH ENDPOINT
# =====================================================

@app.get("/disease/search")
def disease_search(
    q: str = Query(
        ...,
        min_length=2,
        max_length=100,
        description="Disease or health condition to search"
    )
):

    query = q.strip()

    if not re.fullmatch(r"[a-zA-Z0-9\s\-]+", query):
        raise HTTPException(
            status_code=400,
            detail="Invalid disease search query."
        )

    try:

        response = requests.get(
            MEDLINEPLUS_URL,
            params={
                "db": "healthTopics",
                "term": query,
                "retmax": 8,
                "rettype": "brief",
                "tool": "HealthAI"
            },
            timeout=20
        )

        response.raise_for_status()

        root = ElementTree.fromstring(response.content)

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="MedlinePlus service timed out. Please try again."
        )

    except requests.exceptions.RequestException as error:

        print("MedlinePlus API error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to MedlinePlus."
        )

    except ElementTree.ParseError:

        raise HTTPException(
            status_code=502,
            detail="Invalid response received from MedlinePlus."
        )

    results = []

    for document in root.findall(".//document"):

        title = get_content(document, "title")
        summary = get_content(document, "fullSummary")
        snippet = get_content(document, "snippet")
        alternatives = get_content(document, "altTitle")
        groups = get_content(document, "groupName")

        result_url = document.attrib.get("url", "")

        results.append({
            "title": title[0] if title else "Health topic",
            "summary": summary[0] if summary else "",
            "snippet": snippet[0] if snippet else "",
            "also_called": alternatives[:5],
            "categories": groups[:5],
            "url": result_url,
            "source": "MedlinePlus"
        })

    return {
        "success": True,
        "query": query,
        "count": len(results),
        "results": results,
        "source": "MedlinePlus",
        "disclaimer": (
            "Health information is for educational purposes only "
            "and is not a medical diagnosis."
        )
    }
