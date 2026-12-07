
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
    AlertTriangle,
    Loader2,
    ArrowRight,
    ArrowLeft,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import { predictKidney } from "../services/api";

// ==========================================
// INITIAL FORM VALUES
// ==========================================

const initialValues = {
    age: "48",
    bp: "80",
    sg: "1.020",
    al: "0",
    su: "0",
    rbc: "normal",
    pc: "normal",
    pcc: "notpresent",
    ba: "notpresent",
    bgr: "121",
    bu: "36",
    sc: "1.2",
    sod: "138",
    pot: "4.5",
    hemo: "15.4",
    pcv: "44",
    wbcc: "7800",
    rbcc: "5.2",
    htn: "no",
    dm: "no",
    cad: "no",
    appet: "good",
    pe: "no",
    ane: "no",
};

// ==========================================
// REUSABLE FIELD COMPONENT
// ==========================================

function Field({ label, name, value, onChange, options }) {
    return (
        <div className="form-group">
            <label htmlFor={name}>{label}</label>

            <select
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                required
                className="form-control"
            >
                {options.map(([optionValue, optionLabel]) => (
                    <option key={optionValue} value={optionValue}>
                        {optionLabel}
                    </option>
                ))}
            </select>
        </div>
    );
}

function NumberField({
    label,
    name,
    value,
    onChange,
    min,
    max,
    step = "any",
}) {
    return (
        <div className="form-group">
            <label htmlFor={name}>{label}</label>

            <input
                id={name}
                name={name}
                type="number"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={onChange}
                required
                className="form-control"
            />
        </div>
    );
}

// ==========================================
// KIDNEY SCREENING COMPONENT
// ==========================================

export default function KidneyScreening() {
    const navigate = useNavigate();
    const location = useLocation();

    const categoryName =
        location.state?.categoryName || "Kidney";

    const [formData, setFormData] = useState(initialValues);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ==========================================
    // OPTIONS
    // ==========================================

    const normalAbnormalOptions = [
        ["normal", "Normal"],
        ["abnormal", "Abnormal"],
    ];

    const yesNoOptions = [
        ["yes", "Yes"],
        ["no", "No"],
    ];

    const presentOptions = [
        ["present", "Present"],
        ["notpresent", "Not Present"],
    ];

    const albuminOptions = [
        ["0", "0 - Normal"],
        ["1", "1"],
        ["2", "2"],
        ["3", "3"],
        ["4", "4"],
        ["5", "5"],
    ];

    const sugarOptions = [
        ["0", "0 - Normal"],
        ["1", "1"],
        ["2", "2"],
        ["3", "3"],
        ["4", "4"],
        ["5", "5"],
    ];

    const specificGravityOptions = [
        ["1.005", "1.005"],
        ["1.010", "1.010"],
        ["1.015", "1.015"],
        ["1.020", "1.020"],
        ["1.025", "1.025"],
    ];

    // ==========================================
    // HANDLE INPUT CHANGE
    // ==========================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // ==========================================
    // SUBMIT KIDNEY SCREENING
    // ==========================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            const patientData = {};

            Object.entries(formData).forEach(([key, value]) => {
                patientData[key] = [
                    "age", "bp", "bgr", "bu", "sc",
                    "sod", "pot", "hemo", "pcv", "wbcc", "rbcc"
                ].includes(key)
                    ? Number(value)
                    : value;
            });

            const result = await predictKidney(patientData);

            if (!result || typeof result !== "object") {
                throw new Error(
                    "Kidney API returned an invalid response."
                );
            }

            navigate("/screening/results", {
                state: {
                    categoryName,
                    result,
                },
            });

        } catch (err) {
            console.error("Kidney prediction error:", err);

            setError(
                err.message || "Kidney screening failed."
            );

        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // BACK BUTTON
    // ==========================================

    const handleBack = () => {
        navigate("/screening", {
            state: { categoryName },
        });
    };

    // ==========================================
    // UI
    // ==========================================

    return (
        <AppLayout>
            <PageHeading
                eyebrow="STEP 2 OF 3"
                title="Kidney Health Assessment"
                subtitle="Enter patient health information and laboratory results for AI-based kidney screening."
            />

            <div className="panel screening-panel">
                <div className="upload-section">

                    <h3>Kidney Disease Screening</h3>

                    <p>
                        Complete the following 24 health indicators
                        using available medical test results.
                    </p>

                    <form onSubmit={handleSubmit}>

                        {/* BASIC HEALTH INFORMATION */}

                        <h3 className="probability-heading">
                            Basic Health Information
                        </h3>

                        <div className="form-grid">

                            <NumberField
                                label="Age (years)"
                                name="age"
                                value={formData.age}
                                onChange={handleChange}
                                min="1"
                                max="120"
                                step="1"
                            />

                            <NumberField
                                label="Blood Pressure (mmHg)"
                                name="bp"
                                value={formData.bp}
                                onChange={handleChange}
                                min="1"
                                max="300"
                            />

                            <Field
                                label="Specific Gravity"
                                name="sg"
                                value={formData.sg}
                                onChange={handleChange}
                                options={specificGravityOptions}
                            />

                            <Field
                                label="Albumin"
                                name="al"
                                value={formData.al}
                                onChange={handleChange}
                                options={albuminOptions}
                            />

                            <Field
                                label="Sugar"
                                name="su"
                                value={formData.su}
                                onChange={handleChange}
                                options={sugarOptions}
                            />

                        </div>

                        {/* BLOOD AND URINE TESTS */}

                        <h3 className="probability-heading">
                            Blood and Urine Test Results
                        </h3>

                        <div className="form-grid">

                            <Field
                                label="Red Blood Cells"
                                name="rbc"
                                value={formData.rbc}
                                onChange={handleChange}
                                options={normalAbnormalOptions}
                            />

                            <Field
                                label="Pus Cell"
                                name="pc"
                                value={formData.pc}
                                onChange={handleChange}
                                options={normalAbnormalOptions}
                            />

                            <Field
                                label="Pus Cell Clumps"
                                name="pcc"
                                value={formData.pcc}
                                onChange={handleChange}
                                options={presentOptions}
                            />

                            <Field
                                label="Bacteria"
                                name="ba"
                                value={formData.ba}
                                onChange={handleChange}
                                options={presentOptions}
                            />

                            <NumberField
                                label="Blood Glucose Random"
                                name="bgr"
                                value={formData.bgr}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Blood Urea"
                                name="bu"
                                value={formData.bu}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Serum Creatinine"
                                name="sc"
                                value={formData.sc}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Sodium"
                                name="sod"
                                value={formData.sod}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Potassium"
                                name="pot"
                                value={formData.pot}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Hemoglobin"
                                name="hemo"
                                value={formData.hemo}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Packed Cell Volume"
                                name="pcv"
                                value={formData.pcv}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="White Blood Cell Count"
                                name="wbcc"
                                value={formData.wbcc}
                                onChange={handleChange}
                                min="0"
                            />

                            <NumberField
                                label="Red Blood Cell Count"
                                name="rbcc"
                                value={formData.rbcc}
                                onChange={handleChange}
                                min="0"
                            />

                        </div>

                        {/* MEDICAL HISTORY */}

                        <h3 className="probability-heading">
                            Medical History
                        </h3>

                        <div className="form-grid">

                            <Field
                                label="Hypertension"
                                name="htn"
                                value={formData.htn}
                                onChange={handleChange}
                                options={yesNoOptions}
                            />

                            <Field
                                label="Diabetes Mellitus"
                                name="dm"
                                value={formData.dm}
                                onChange={handleChange}
                                options={yesNoOptions}
                            />

                            <Field
                                label="Coronary Artery Disease"
                                name="cad"
                                value={formData.cad}
                                onChange={handleChange}
                                options={yesNoOptions}
                            />

                            <Field
                                label="Appetite"
                                name="appet"
                                value={formData.appet}
                                onChange={handleChange}
                                options={[
                                    ["good", "Good"],
                                    ["poor", "Poor"],
                                ]}
                            />

                            <Field
                                label="Pedal Edema"
                                name="pe"
                                value={formData.pe}
                                onChange={handleChange}
                                options={yesNoOptions}
                            />

                            <Field
                                label="Anemia"
                                name="ane"
                                value={formData.ane}
                                onChange={handleChange}
                                options={yesNoOptions}
                            />

                        </div>

                        {/* ERROR MESSAGE */}

                        {error && (
                            <div className="notice warning">
                                <AlertTriangle size={17} />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* ACTION BUTTONS */}

                        <div className="form-actions screening-actions">

                            <button
                                type="button"
                                className="btn btn-light"
                                onClick={handleBack}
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
                                            size={15}
                                            className="spin"
                                        />
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        Analyze Kidney Health
                                        <ArrowRight size={15} />
                                    </>
                                )}
                            </button>

                        </div>

                        <div className="result-disclaimer">
                            <AlertTriangle size={17} />

                            <span>
                                This AI-based screening provides an
                                estimate only and is not a medical
                                diagnosis. Consult a qualified
                                healthcare professional for clinical
                                evaluation.
                            </span>
                        </div>

                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
