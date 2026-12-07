const BONE_API_URL = "http://127.0.0.1:8000";
const EYE_API_URL = "http://127.0.0.1:8001";
const RESPIRATORY_API_URL = "http://127.0.0.1:8002";
const DIABETES_API_URL = "http://127.0.0.1:8003";
const DENTAL_API_URL = "http://127.0.0.1:8004";
const KIDNEY_API_URL = "http://127.0.0.1:8009";
const SKIN_API_URL = "http://127.0.0.1:8010";
const LIVER_API_URL = "http://127.0.0.1:8011";
const METABOLIC_API_URL = "http://127.0.0.1:8012";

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
