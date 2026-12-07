
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
    Activity,
    ArrowLeft,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import { predictMetabolic } from "../services/api";

// ==========================================
// INITIAL FORM DATA
// ==========================================

const INITIAL_FORM = {
    age: "",
    gender: "",
    ethnicity: "",
    poverty_ratio: "",
    education: "",
    marital_status: "",
    crp_mgl: "",
    vigorous_work_activity: "",
    moderate_work_activity: "",
    vigorous_minutes_per_day: "",
    vigorous_recreational: "",
    moderate_rec_minutes: "",
    calories: "",
    carbs_g: "",
    fat_g: "",
    protein_g: "",
    sodium_mg: "",
    saturated_fat_g: "",
    activity_score: "",
    protein_ratio: "",
};

// ==========================================
// FORM FIELD CONFIGURATION
// ==========================================

const FIELD_GROUPS = [
    {
        title: "Personal information",
        fields: [
            {
                name: "age",
                label: "Age",
                type: "number",
                placeholder: "Enter your age",
                min: 1,
                max: 120,
            },
            {
                name: "gender",
                label: "Gender",
                type: "select",
                options: [
                    { value: "1", label: "Male (Code 1)" },
                    { value: "2", label: "Female (Code 2)" },
                ],
            },
            {
                name: "ethnicity",
                label: "Ethnicity",
                type: "select",
                options: [
                    {
                        value: "1",
                        label: "Mexican American (Code 1)",
                    },
                    {
                        value: "2",
                        label: "Other Hispanic (Code 2)",
                    },
                    {
                        value: "3",
                        label: "Non-Hispanic White (Code 3)",
                    },
                    {
                        value: "4",
                        label: "Non-Hispanic Black (Code 4)",
                    },
                    {
                        value: "6",
                        label: "Non-Hispanic Asian (Code 6)",
                    },
                    {
                        value: "7",
                        label: "Other / Multiracial (Code 7)",
                    },
                ],
            },
            {
                name: "poverty_ratio",
                label: "Poverty income ratio",
                type: "number",
                placeholder: "Enter poverty income ratio",
                min: 0,
                step: "any",
            },
            {
                name: "education",
                label: "Education",
                type: "select",
                options: [
                    {
                        value: "1",
                        label: "Below 9th grade (Code 1)",
                    },
                    {
                        value: "2",
                        label: "9th–11th grade (Code 2)",
                    },
                    {
                        value: "3",
                        label: "High school / GED (Code 3)",
                    },
                    {
                        value: "4",
                        label: "Some college / Associate degree (Code 4)",
                    },
                    {
                        value: "5",
                        label: "College graduate or above (Code 5)",
                    },
                    {
                        value: "7",
                        label: "Refused (Code 7)",
                    },
                    {
                        value: "9",
                        label: "Don't know (Code 9)",
                    },
                ],
            },
            {
                name: "marital_status",
                label: "Marital status",
                type: "select",
                options: [
                    {
                        value: "1",
                        label: "Married (Code 1)",
                    },
                    {
                        value: "2",
                        label: "Widowed (Code 2)",
                    },
                    {
                        value: "3",
                        label: "Divorced (Code 3)",
                    },
                    {
                        value: "77",
                        label: "Refused (Code 77)",
                    },
                    {
                        value: "99",
                        label: "Don't know (Code 99)",
                    },
                ],
            },
        ],
    },
    {
        title: "Health and physical activity",
        fields: [
            {
                name: "crp_mgl",
                label: "CRP (mg/L)",
                type: "number",
                placeholder: "Enter CRP value",
                min: 0,
                step: "any",
            },
            {
                name: "vigorous_work_activity",
                label: "Vigorous work activity",
                type: "select",
                options: [
                    { value: "1", label: "Yes (Code 1)" },
                    { value: "2", label: "No (Code 2)" },
                ],
            },
            {
                name: "moderate_work_activity",
                label: "Moderate work activity",
                type: "select",
                options: [
                    { value: "1", label: "Yes (Code 1)" },
                    { value: "2", label: "No (Code 2)" },
                ],
            },
            {
                name: "vigorous_minutes_per_day",
                label: "Vigorous activity minutes per day",
                type: "number",
                placeholder: "Enter minutes",
                min: 0,
            },
            {
                name: "vigorous_recreational",
                label: "Vigorous recreational activity",
                type: "select",
                options: [
                    { value: "1", label: "Yes (Code 1)" },
                    { value: "2", label: "No (Code 2)" },
                ],
            },
            {
                name: "moderate_rec_minutes",
                label: "Moderate recreational activity minutes",
                type: "number",
                placeholder: "Enter minutes",
                min: 0,
            },
            {
                name: "activity_score",
                label: "Activity score",
                type: "number",
                placeholder: "Enter activity score (0–100)",
                min: 0,
                max: 100,
                step: "any",
            },
        ],
    },
    {
        title: "Dietary information",
        fields: [
            {
                name: "calories",
                label: "Calories (kcal)",
                type: "number",
                placeholder: "Enter daily calories",
                min: 0,
                step: "any",
            },
            {
                name: "carbs_g",
                label: "Carbohydrates (g)",
                type: "number",
                placeholder: "Enter carbohydrates",
                min: 0,
                step: "any",
            },
            {
                name: "fat_g",
                label: "Total fat (g)",
                type: "number",
                placeholder: "Enter total fat",
                min: 0,
                step: "any",
            },
            {
                name: "protein_g",
                label: "Protein (g)",
                type: "number",
                placeholder: "Enter protein",
                min: 0,
                step: "any",
            },
            {
                name: "sodium_mg",
                label: "Sodium (mg)",
                type: "number",
                placeholder: "Enter sodium",
                min: 0,
                step: "any",
            },
            {
                name: "saturated_fat_g",
                label: "Saturated fat (g)",
                type: "number",
                placeholder: "Enter saturated fat",
                min: 0,
                step: "any",
            },
            {
                name: "protein_ratio",
                label: "Protein ratio",
                type: "number",
                placeholder: "Enter protein ratio",
                min: 0,
                step: "any",
            },
        ],
    },
];

// ==========================================
// MAIN METABOLIC SCREENING COMPONENT
// ==========================================

export default function MetabolicScreening() {
    const navigate = useNavigate();
    const location = useLocation();

    const categoryName =
        location.state?.categoryName || "Metabolic";

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ==========================================
    // HANDLE INPUT CHANGES
    // ==========================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };

    // ==========================================
    // FORM VALIDATION
    // ==========================================

    const validateForm = () => {
        for (const [key, value] of Object.entries(formData)) {
            if (
                value === "" ||
                value === null ||
                value === undefined
            ) {
                return `Please enter or select ${key.replaceAll("_", " ")}.`;
            }

            if (!Number.isFinite(Number(value))) {
                return `Please enter a valid value for ${key.replaceAll("_", " ")}.`;
            }

            if (Number(value) < 0) {
                return `${key.replaceAll("_", " ")} cannot be negative.`;
            }
        }

        if (
            Number(formData.age) < 1 ||
            Number(formData.age) > 120
        ) {
            return "Please enter an age between 1 and 120.";
        }

        if (Number(formData.activity_score) > 100) {
            return "Activity score must be between 0 and 100.";
        }

        if (Number(formData.protein_ratio) > 1) {
            return "Protein ratio should be between 0 and 1.";
        }

        return "";
    };

    // ==========================================
    // SUBMIT FORM
    // ==========================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        try {
            setLoading(true);
            setError("");

            // Convert all form values into numbers.
            const patientData = {};

            Object.entries(formData).forEach(([key, value]) => {
                patientData[key] = Number(value);
            });

            // Call Metabolic API.
            const response = await predictMetabolic(patientData);

            // Validate API response.
            const valid =
                response &&
                response.success === true &&
                [0, 1].includes(Number(response.prediction)) &&
                ["Healthy", "At Risk"].includes(response.result) &&
                Number.isFinite(
                    Number(response.risk_probability_percent)
                ) &&
                Number(response.risk_probability_percent) >= 0 &&
                Number(response.risk_probability_percent) <= 100 &&
                Number.isFinite(Number(response.threshold)) &&
                Number(response.threshold) >= 0 &&
                Number(response.threshold) <= 1;

            if (!valid) {
                throw new Error(
                    "The Metabolic API returned an invalid response."
                );
            }

            // Navigate to common results page.
            navigate("/screening/results", {
                state: {
                    categoryName,
                    result: response,
                },
            });

        } catch (err) {
            console.error("Metabolic screening error:", err);

            setError(
                err.message ||
                "Unable to complete Metabolic screening. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // RENDER FORM
    // ==========================================

    return (
        <AppLayout>
            <PageHeading
                eyebrow="STEP 2 OF 3"
                title="Metabolic Screening"
                subtitle="Enter your personal, physical activity, and dietary information to receive an experimental metabolic risk screening estimate."
            />

            <div className="panel screening-form-panel">

                <div className="result-status">
                    <div className="next-step">
                        <Activity size={17} />
                        Metabolic assessment
                    </div>

                    <span className="eyebrow">
                        METABOLIC SCREENING
                    </span>
                </div>

                <form onSubmit={handleSubmit}>

                    {FIELD_GROUPS.map((group) => (
                        <section
                            className="metabolic-form-section"
                            key={group.title}
                        >
                            <h3 className="probability-heading">
                                {group.title}
                            </h3>

                            <div className="form-grid">
                                {group.fields.map((field) => (
                                    <div
                                        className="form-group"
                                        key={field.name}
                                    >
                                        <label htmlFor={field.name}>
                                            {field.label}
                                        </label>

                                        {field.type === "select" ? (
                                            <select
                                                id={field.name}
                                                name={field.name}
                                                className="form-control"
                                                value={formData[field.name]}
                                                onChange={handleChange}
                                                required
                                            >
                                                <option value="">
                                                    Select an option
                                                </option>

                                                {field.options.map((option) => (
                                                    <option
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <input
                                                id={field.name}
                                                name={field.name}
                                                type="number"
                                                className="form-control"
                                                placeholder={field.placeholder}
                                                value={formData[field.name]}
                                                onChange={handleChange}
                                                min={field.min}
                                                max={field.max}
                                                step={field.step || "1"}
                                                required
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))}

                    {/* ERROR MESSAGE */}

                    {error && (
                        <div className="notice warning">
                            <AlertTriangle size={17} />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* DISCLAIMER */}

                    <div className="result-disclaimer">
                        <AlertTriangle size={17} />

                        <span>
                            This is an experimental machine learning
                            screening tool. It does not provide a
                            medical diagnosis. Consult a qualified
                            healthcare professional for medical advice.
                        </span>
                    </div>

                    {/* ACTION BUTTONS */}

                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-light"
                            onClick={() => navigate("/screening")}
                            disabled={loading}
                        >
                            <ArrowLeft size={15} />
                            Back
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <Loader2
                                        size={17}
                                        className="spin"
                                    />
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <Activity size={17} />
                                    Analyze Metabolic Risk
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
