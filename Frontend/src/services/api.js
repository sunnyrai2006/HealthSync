
// ==========================================
// HEALTHSYNC API CONFIGURATION
// ==========================================

// Uses Vercel environment variables in production.
// Falls back to localhost during local development.

const getApiUrl = (envName, localPort) => {
    const configuredUrl = import.meta.env[envName];

    if (configuredUrl) {
        return configuredUrl.replace(/\/+$/, "");
    }

    if (import.meta.env.DEV) {
        return `http://127.0.0.1:${localPort}`;
    }

    throw new Error(
        `Missing environment variable: ${envName}`
    );
};

const BONE_API_URL = getApiUrl("VITE_BONE_API_URL", 8000);
const EYE_API_URL = getApiUrl("VITE_EYE_API_URL", 8001);
const RESPIRATORY_API_URL = getApiUrl("VITE_RESPIRATORY_API_URL", 8002);
const DIABETES_API_URL = getApiUrl("VITE_DIABETES_API_URL", 8003);
const DENTAL_API_URL = getApiUrl("VITE_DENTAL_API_URL", 8004);
const KIDNEY_API_URL = getApiUrl("VITE_KIDNEY_API_URL", 8009);
const SKIN_API_URL = getApiUrl("VITE_SKIN_API_URL", 8010);
const LIVER_API_URL = getApiUrl("VITE_LIVER_API_URL", 8011);
const METABOLIC_API_URL = getApiUrl("VITE_METABOLIC_API_URL", 8012);
const DISEASE_API_URL = getApiUrl("VITE_DISEASE_API_URL", 8006);
const MEDICINE_API_URL = getApiUrl("VITE_MEDICINE_API_URL", 8005);
const NUTRITION_API_URL = getApiUrl("VITE_NUTRITION_API_URL", 8007);
const MEAL_PLAN_API_URL = getApiUrl("VITE_MEAL_PLAN_API_URL", 8008);


// ==========================================
// BONE & JOINT PREDICTION
// ==========================================

export async function predictBoneXray(imageFile) {
    const formData = new FormData();
    formData.append("file", imageFile);

    const response = await fetch(
        `${BONE_API_URL}/predict`,
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || "Bone & Joint prediction failed."
        );
    }

    return data;
}

// ==========================================
// EYE DISEASE PREDICTION
// ==========================================

export async function predictEye(imageFile) {
    const formData = new FormData();
    formData.append("file", imageFile);

    const response = await fetch(
        `${EYE_API_URL}/predict/eye`,
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || "Eye prediction failed."
        );
    }

    return data;
}

// ==========================================
// RESPIRATORY DISEASE PREDICTION
// ==========================================

export async function predictRespiratory(imageFile) {
    const formData = new FormData();
    formData.append("image", imageFile);

    const response = await fetch(
        `${RESPIRATORY_API_URL}/predict/respiratory`,
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.error ||
            "Respiratory prediction failed."
        );
    }

    return data;
}

// ==========================================
// DIABETES PREDICTION
// ==========================================

export async function predictDiabetes(patientData) {
    const response = await fetch(
        `${DIABETES_API_URL}/predict/diabetes`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(patientData),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.message ||
            "Diabetes prediction failed."
        );
    }

    return data;
}

// ==========================================
// DENTAL X-RAY PREDICTION
// ==========================================

export async function predictDental(imageFile) {
    const formData = new FormData();
    formData.append("file", imageFile);

    const response = await fetch(
        `${DENTAL_API_URL}/predict/dental`,
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.message ||
            "Dental prediction failed."
        );
    }

    return data;
}

// ==========================================
// KIDNEY DISEASE PREDICTION
// ==========================================

export async function predictKidney(patientData) {
    const response = await fetch(
        `${KIDNEY_API_URL}/predict`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(patientData),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.message ||
            "Kidney prediction failed."
        );
    }

    return data;
}

// ==========================================
// CHECK BONE & JOINT API
// ==========================================

export async function checkAPI() {
    const response = await fetch(
        `${BONE_API_URL}/health`
    );

    if (!response.ok) {
        throw new Error(
            "Bone & Joint API is not available."
        );
    }

    return response.json();
}

// ==========================================
// CHECK EYE API
// ==========================================

export async function checkEyeAPI() {
    const response = await fetch(
        `${EYE_API_URL}/health`
    );

    if (!response.ok) {
        throw new Error(
            "Eye API is not available."
        );
    }

    return response.json();
}

// ==========================================
// CHECK RESPIRATORY API
// ==========================================

export async function checkRespiratoryAPI() {
    const response = await fetch(
        `${RESPIRATORY_API_URL}/health`
    );

    if (!response.ok) {
        throw new Error(
            "Respiratory API is not available."
        );
    }

    return response.json();
}

// ==========================================
// CHECK DIABETES API
// ==========================================

export async function checkDiabetesAPI() {
    const response = await fetch(
        `${DIABETES_API_URL}/health`
    );

    if (!response.ok) {
        throw new Error(
            "Diabetes API is not available."
        );
    }

    return response.json();
}

// ==========================================
// CHECK DENTAL API
// ==========================================

export async function checkDentalAPI() {
    const response = await fetch(
        `${DENTAL_API_URL}/health`
    );

    if (!response.ok) {
        throw new Error("Dental API is not available.");
    }

    return response.json();
}

// ==========================================
// CHECK KIDNEY API
// ==========================================

export async function checkKidneyAPI() {
    const response = await fetch(
        `${KIDNEY_API_URL}/health`
    );

    if (!response.ok) {
        throw new Error(
            "Kidney API is not available."
        );
    }

    return response.json();
}

// ==========================================
// SKIN DISEASE PREDICTION
// ==========================================


export async function predictSkin(imageFile) {
    const formData = new FormData();
    formData.append("file", imageFile);

    const response = await fetch(`${SKIN_API_URL}/predict`, {
        method: "POST",
        body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || "Skin prediction failed."
        );
    }

    return data;
}

// ==========================================
// LIVER DISEASE PREDICTION
// ==========================================

export async function predictLiver(patientData) {
    const response = await fetch(`${LIVER_API_URL}/predict`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(patientData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || "Liver prediction failed."
        );
    }

    return data;
}

// ==========================================
// METABOLIC DISEASE PREDICTION
// ==========================================

export async function predictMetabolic(patientData) {
    const response = await fetch(
        `${METABOLIC_API_URL}/predict`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(patientData),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || "Metabolic screening failed."
        );
    }

    return data;
}


// ==========================================
// EXTERNAL API SERVICES
// ==========================================

async function externalApiRequest(url, options = {}) {
    let response;

    try {
        response = await fetch(url, options);
    } catch (error) {
        console.error("External API network error:", url, error);
        throw new Error(
            `Could not connect to the API. Check its Render service, URL and CORS settings: ${url}`
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.message ||
            `API request failed with status ${response.status}`
        );
    }

    return data;
}

// DISEASE INFORMATION — MedlinePlus
export async function searchDisease(query) {
    const params = new URLSearchParams({ q: query });

    return externalApiRequest(
        `${DISEASE_API_URL}/disease/search?${params}`
    );
}

// MEDICINE INFORMATION — FDA openFDA
export async function searchMedicine(query) {
    const params = new URLSearchParams({ q: query });

    return externalApiRequest(
        `${MEDICINE_API_URL}/medicine/search?${params}`
    );
}

// FOOD NUTRITION — USDA FoodData Central
export async function searchNutrition(query) {
    const params = new URLSearchParams({ q: query });

    return externalApiRequest(
        `${NUTRITION_API_URL}/nutrition/search?${params}`
    );
}

export async function getFoodNutritionDetails(fdcId) {
    return externalApiRequest(
        `${NUTRITION_API_URL}/nutrition/food/${encodeURIComponent(fdcId)}`
    );
}

// MEAL PLANNER — Spoonacular
export async function generateMealPlan(mealPlanData) {
    return externalApiRequest(
        `${MEAL_PLAN_API_URL}/meal-plan/generate`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(mealPlanData),
        }
    );
}

// ==========================================
// EXTERNAL API HEALTH CHECKS
// ==========================================

export async function checkDiseaseAPI() {
    return externalApiRequest(`${DISEASE_API_URL}/health`);
}

export async function checkMedicineAPI() {
    return externalApiRequest(`${MEDICINE_API_URL}/health`);
}

export async function checkNutritionAPI() {
    return externalApiRequest(`${NUTRITION_API_URL}/health`);
}

export async function checkMealPlanAPI() {
    return externalApiRequest(`${MEAL_PLAN_API_URL}/health`);
}
