
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    AlertTriangle,
    Loader2,
    ArrowRight,
    ArrowLeft,
} from "lucide-react";

import { predictDiabetes } from "../services/api";

const initialValues = {
    HighBP: "0",
    HighChol: "0",
    CholCheck: "1",
    BMI: "25",
    Smoker: "0",
    Stroke: "0",
    HeartDiseaseorAttack: "0",
    PhysActivity: "1",
    Fruits: "1",
    Veggies: "1",
    HvyAlcoholConsump: "0",
    AnyHealthcare: "1",
    NoDocbcCost: "0",
    GenHlth: "3",
    MentHlth: "0",
    PhysHlth: "0",
    DiffWalk: "0",
    Sex: "1",
    Age: "8",
    Education: "5",
    Income: "6",
};

const yesNoOptions = [
    ["1", "Yes"],
    ["0", "No"],
];

const ageOptions = [
    ["1", "18–24 years"],
    ["2", "25–29 years"],
    ["3", "30–34 years"],
    ["4", "35–39 years"],
    ["5", "40–44 years"],
    ["6", "45–49 years"],
    ["7", "50–54 years"],
    ["8", "55–59 years"],
    ["9", "60–64 years"],
    ["10", "65–69 years"],
    ["11", "70–74 years"],
    ["12", "75–79 years"],
    ["13", "80 years or older"],
];

const educationOptions = [
    ["1", "Never attended / Kindergarten"],
    ["2", "Grades 1–8"],
    ["3", "Grades 9–11"],
    ["4", "Grade 12 / GED"],
    ["5", "College 1–3 years"],
    ["6", "College 4 years or more"],
];

const incomeOptions = [
    ["1", "Less than $10,000"],
    ["2", "$10,000–$14,999"],
    ["3", "$15,000–$19,999"],
    ["4", "$20,000–$24,999"],
    ["5", "$25,000–$34,999"],
    ["6", "$35,000–$49,999"],
    ["7", "$50,000–$74,999"],
    ["8", "$75,000 or more"],
];

const healthOptions = [
    ["1", "Excellent"],
    ["2", "Very good"],
    ["3", "Good"],
    ["4", "Fair"],
    ["5", "Poor"],
];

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
                {options.map((option, index) => {
                    let optionValue;
                    let optionLabel;

                    if (Array.isArray(option)) {
                        [optionValue, optionLabel] = option;
                    } else {
                        optionValue = option.value;
                        optionLabel = option.label;
                    }

                    return (
                        <option
                            key={optionValue ?? index}
                            value={optionValue}
                        >
                            {optionLabel}
                        </option>
                    );
                })}
            </select>
        </div>
    );
}

export default function DiabetesForm({ categoryName = "Diabetes" }) {
    const navigate = useNavigate();

    const [formData, setFormData] = useState(initialValues);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            const patientData = {};

            Object.entries(formData).forEach(([key, value]) => {
                patientData[key] = Number(value);
            });

            const result = await predictDiabetes(patientData);

            if (!result || typeof result !== "object") {
                throw new Error(
                    "The Diabetes API returned an invalid response."
                );
            }

            navigate("/screening/results", {
                state: {
                    categoryName,
                    result,
                },
            });
        } catch (err) {
            console.error("Diabetes prediction error:", err);
            setError(err.message || "Diabetes prediction failed.");
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        navigate("/screening");
    };

    return (
        <div className="panel screening-panel">
            <div className="upload-section">
                <h3>Diabetes Health Assessment</h3>

                <p>
                    Enter your health information to receive an
                    AI-generated diabetes screening estimate.
                </p>

                <form onSubmit={handleSubmit}>
                    <h3 className="probability-heading">
                        Basic Health Information
                    </h3>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="BMI">
                                Body Mass Index (BMI)
                            </label>

                            <input
                                id="BMI"
                                name="BMI"
                                type="number"
                                min="12"
                                max="98"
                                step="1"
                                value={formData.BMI}
                                onChange={handleChange}
                                required
                                className="form-control"
                            />
                        </div>

                        <Field
                            label="Age group"
                            name="Age"
                            value={formData.Age}
                            onChange={handleChange}
                            options={ageOptions}
                        />

                        <Field
                            label="Sex (as recorded in dataset)"
                            name="Sex"
                            value={formData.Sex}
                            onChange={handleChange}
                            options={[
                                ["1", "Male"],
                                ["0", "Female"],
                            ]}
                        />

                        <Field
                            label="Education level"
                            name="Education"
                            value={formData.Education}
                            onChange={handleChange}
                            options={educationOptions}
                        />

                        <Field
                            label="Income category"
                            name="Income"
                            value={formData.Income}
                            onChange={handleChange}
                            options={incomeOptions}
                        />

                        <Field
                            label="General health"
                            name="GenHlth"
                            value={formData.GenHlth}
                            onChange={handleChange}
                            options={healthOptions}
                        />
                    </div>

                    <h3 className="probability-heading">
                        Medical History
                    </h3>

                    <div className="form-grid">
                        <Field
                            label="High blood pressure"
                            name="HighBP"
                            value={formData.HighBP}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="High cholesterol"
                            name="HighChol"
                            value={formData.HighChol}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Cholesterol check in past 5 years"
                            name="CholCheck"
                            value={formData.CholCheck}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="History of stroke"
                            name="Stroke"
                            value={formData.Stroke}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Heart disease or heart attack"
                            name="HeartDiseaseorAttack"
                            value={formData.HeartDiseaseorAttack}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Difficulty walking"
                            name="DiffWalk"
                            value={formData.DiffWalk}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Healthcare coverage"
                            name="AnyHealthcare"
                            value={formData.AnyHealthcare}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Could not see doctor due to cost"
                            name="NoDocbcCost"
                            value={formData.NoDocbcCost}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />
                    </div>

                    <h3 className="probability-heading">
                        Lifestyle Information
                    </h3>

                    <div className="form-grid">
                        <Field
                            label="Smoker"
                            name="Smoker"
                            value={formData.Smoker}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Physical activity"
                            name="PhysActivity"
                            value={formData.PhysActivity}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Consumes fruits regularly"
                            name="Fruits"
                            value={formData.Fruits}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Consumes vegetables regularly"
                            name="Veggies"
                            value={formData.Veggies}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />

                        <Field
                            label="Heavy alcohol consumption"
                            name="HvyAlcoholConsump"
                            value={formData.HvyAlcoholConsump}
                            onChange={handleChange}
                            options={yesNoOptions}
                        />
                    </div>

                    <h3 className="probability-heading">
                        Recent Health Condition
                    </h3>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="MentHlth">
                                Days of poor mental health (past 30 days)
                            </label>

                            <input
                                id="MentHlth"
                                name="MentHlth"
                                type="number"
                                min="0"
                                max="30"
                                value={formData.MentHlth}
                                onChange={handleChange}
                                required
                                className="form-control"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="PhysHlth">
                                Days of poor physical health (past 30 days)
                            </label>

                            <input
                                id="PhysHlth"
                                name="PhysHlth"
                                type="number"
                                min="0"
                                max="30"
                                value={formData.PhysHlth}
                                onChange={handleChange}
                                required
                                className="form-control"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="notice warning">
                            <AlertTriangle size={17} />
                            <span>{error}</span>
                        </div>
                    )}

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
                                    Analyze Diabetes Risk
                                    <ArrowRight size={15} />
                                </>
                            )}
                        </button>
                    </div>

                    <div className="result-disclaimer">
                        <AlertTriangle size={17} />

                        <span>
                            This questionnaire uses self-reported health
                            indicators from the BRFSS dataset. Results are
                            research screening estimates, not a medical
                            diagnosis.
                        </span>
                    </div>
                </form>
            </div>
        </div>
    );
}
