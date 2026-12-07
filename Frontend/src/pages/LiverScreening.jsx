
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
    ArrowLeft,
    ArrowRight,
    Activity,
    AlertTriangle,
    Loader2,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";

import { predictLiver } from "../services/api";


const INITIAL_FORM = {
    Age: "",
    Gender: "",
    TB: "",
    DB: "",
    Alkphos: "",
    Sgpt: "",
    Sgot: "",
    TP: "",
    ALB: "",
    AG_Ratio: "",
};


function NumberField({
    label,
    name,
    value,
    onChange,
    min = 0,
    max,
    step = "any",
    placeholder = "Enter value",
}) {
    return (
        <div className="form-group">
            <label htmlFor={name}>{label}</label>

            <input
                id={name}
                name={name}
                type="number"
                className="form-control"
                value={value}
                onChange={onChange}
                min={min}
                max={max}
                step={step}
                placeholder={placeholder}
                required
            />
        </div>
    );
}


export default function LiverScreening() {
    const navigate = useNavigate();
    const location = useLocation();

    const categoryName =
        location.state?.categoryName || "Liver";

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };


    const handleSubmit = async (event) => {
        event.preventDefault();

        if (loading) return;

        setError("");

        // Check required fields
        const emptyField = Object.entries(formData).find(
            ([, value]) => value === ""
        );

        if (emptyField) {
            setError("Please complete all fields.");
            return;
        }

        // Validate age
        const age = Number(formData.Age);

        if (!Number.isFinite(age) || age < 1 || age > 120) {
            setError("Age must be between 1 and 120 years.");
            return;
        }

        // Validate gender
        if (!["Male", "Female"].includes(formData.Gender)) {
            setError("Please select a valid gender.");
            return;
        }

        // Validate numeric inputs
        const numericFields = [
            "TB",
            "DB",
            "Alkphos",
            "Sgpt",
            "Sgot",
            "TP",
            "ALB",
            "AG_Ratio",
        ];

        for (const field of numericFields) {
            const value = Number(formData[field]);

            if (!Number.isFinite(value) || value < 0) {
                setError(
                    `${field} must be a valid non-negative number.`
                );
                return;
            }
        }

        // Prepare API input
        const patientData = {
            Age: age,
            Gender: formData.Gender,
            TB: Number(formData.TB),
            DB: Number(formData.DB),
            Alkphos: Number(formData.Alkphos),
            Sgpt: Number(formData.Sgpt),
            Sgot: Number(formData.Sgot),
            TP: Number(formData.TP),
            ALB: Number(formData.ALB),
            AG_Ratio: Number(formData.AG_Ratio),
        };

        try {
            setLoading(true);

            const response = await predictLiver(patientData);

            if (
                response.model_status !== "success" ||
                ![0, 1].includes(Number(response.prediction)) ||
                !Number.isFinite(
                    Number(response.disease_probability)
                ) ||
                Number(response.disease_probability) < 0 ||
                Number(response.disease_probability) > 100 ||
                typeof response.result !== "string"
            ) {
                throw new Error(
                    "The Liver API returned an invalid response."
                );
            }

            // Normalize the API response for ScreeningResults.jsx
            const result = {
                ...response,
                success: true,
                model: "Random Forest",
            };

            navigate("/screening/results", {
                state: {
                    categoryName,
                    result,
                },
            });

        } catch (err) {
            console.error("Liver screening error:", err);

            setError(
                err.message ||
                "Unable to complete Liver screening. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };


    return (
        <AppLayout>
            <PageHeading
                eyebrow="STEP 2 OF 3"
                title="Liver Disease Screening"
                subtitle="Enter the patient's health and liver blood test values for AI-based screening."
            />

            <div className="panel screening-panel">

                <div className="upload-section">

                    <div className="next-step">
                        <Activity size={18} />
                        Liver Health Assessment
                    </div>

                    <p className="muted">
                        Enter the values from the patient's laboratory
                        report. All fields are required.
                    </p>

                </div>


                <form onSubmit={handleSubmit}>

                    <h3 className="probability-heading">
                        Patient Information
                    </h3>

                    <div className="form-grid">

                        <NumberField
                            label="Age (years)"
                            name="Age"
                            value={formData.Age}
                            onChange={handleChange}
                            min={1}
                            max={120}
                            step="1"
                            placeholder="Enter age"
                        />

                        <div className="form-group">
                            <label htmlFor="Gender">
                                Gender
                            </label>

                            <select
                                id="Gender"
                                name="Gender"
                                className="form-control"
                                value={formData.Gender}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select gender
                                </option>

                                <option value="Male">
                                    Male
                                </option>

                                <option value="Female">
                                    Female
                                </option>
                            </select>
                        </div>

                    </div>


                    <h3 className="probability-heading">
                        Liver Function Test Values
                    </h3>

                    <p className="muted">
                        Enter the laboratory measurements exactly as
                        reported. Do not estimate missing values.
                    </p>

                    <div className="form-grid">

                        <NumberField
                            label="Total Bilirubin (TB)"
                            name="TB"
                            value={formData.TB}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="Direct Bilirubin (DB)"
                            name="DB"
                            value={formData.DB}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="Alkaline Phosphatase (Alkphos)"
                            name="Alkphos"
                            value={formData.Alkphos}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="SGPT"
                            name="Sgpt"
                            value={formData.Sgpt}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="SGOT"
                            name="Sgot"
                            value={formData.Sgot}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="Total Proteins (TP)"
                            name="TP"
                            value={formData.TP}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="Albumin (ALB)"
                            name="ALB"
                            value={formData.ALB}
                            onChange={handleChange}
                        />

                        <NumberField
                            label="Albumin/Globulin Ratio"
                            name="AG_Ratio"
                            value={formData.AG_Ratio}
                            onChange={handleChange}
                        />

                    </div>


                    {error && (
                        <div className="notice warning">
                            <AlertTriangle size={17} />

                            <span>{error}</span>
                        </div>
                    )}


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
                                        size={16}
                                        className="spin"
                                    />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    Analyze Liver Health
                                    <ArrowRight size={15} />
                                </>
                            )}
                        </button>

                    </div>

                </form>

            </div>
        </AppLayout>
    );
}
