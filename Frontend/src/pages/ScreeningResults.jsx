
import React, { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    CheckCircle,
    AlertTriangle,
    ArrowLeft,
    RotateCcw,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import { categories } from "../data/categories";

import {
    collection,
    doc,
    writeBatch,
    serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";

const SKIN_CLASS_LABELS = {
    akiec: "Actinic Keratoses",
    bcc: "Basal Cell Carcinoma",
    bkl: "Benign Keratosis-like Lesions",
    df: "Dermatofibroma",
    mel: "Melanoma",
    nv: "Melanocytic Nevi",
    vasc: "Vascular Lesions",
};


// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function Disclaimer({ children }) {
    return (
        <div className="result-disclaimer">
            <AlertTriangle size={17} />
            <span>
                {children || (
                    <>
                        Research screening result only. This is not a
                        medical diagnosis. Consult a qualified healthcare
                        professional for medical evaluation.
                    </>
                )}
            </span>
        </div>
    );
}


function ProbabilityBar({ label, percentage, abnormal = false }) {
    const value = Number(percentage);

    return (
        <div className="probability-item">
            <div className="probability-label">
                <span>{label}</span>
                <strong>{value.toFixed(2)}%</strong>
            </div>

            <div className="probability-track">
                <div
                    className={
                        "probability-fill " +
                        (abnormal ? "abnormal-fill" : "normal-fill")
                    }
                    style={{
                        width: `${Math.min(100, Math.max(0, value))}%`,
                    }}
                />
            </div>
        </div>
    );
}


function ResultBanner({ title, subtitle, abnormal = false }) {
    return (
        <div
            className={`screening-result-banner ${
                abnormal ? "abnormal" : "normal"
            }`}
        >
            <div>
                <span className="eyebrow">SCREENING RESULT</span>
                <h2>{title}</h2>
                {subtitle && <p>{subtitle}</p>}
            </div>

            <div className="result-status-icon">
                {abnormal ? (
                    <AlertTriangle size={35} />
                ) : (
                    <CheckCircle size={35} />
                )}
            </div>
        </div>
    );
}


// ==========================================
// INVALID RESULT COMPONENT
// ==========================================

function InvalidResult({ navigate, categoryName }) {
    return (
        <AppLayout>
            <PageHeading
                eyebrow="SCREENING REPORT"
                title="Invalid result"
                subtitle="The screening API returned an incomplete or invalid response."
            />

            <div className="panel">
                <p className="muted">
                    Please try the screening again.
                </p>

                <button
                    className="btn btn-primary"
                    onClick={() => {
                        const name = categoryName?.toLowerCase() || "";

                        const target = name.includes("diabetes")
                            ? "/screening/diabetes"
                            : name.includes("metabolic")
                                ? "/screening/metabolic"
                                : name.includes("kidney")
                                    ? "/screening/kidney"
                                    : name.includes("liver")
                                        ? "/screening/liver"
                                        : name.includes("skin")
                                            ? "/screening/upload"
                                            : "/screening/upload";

                        navigate(target, {
                            state: { categoryName },
                        });
                    }}
                >
                    Return to screening
                </button>
            </div>
        </AppLayout>
    );
}


// ==========================================
// MAIN SCREENING RESULTS
// ==========================================

export default function ScreeningResults() {
    const navigate = useNavigate();
    const location = useLocation();

    const { categoryName, result } = location.state || {};


    // ==========================================
    // SAVE SCREENING RESULT TO FIRESTORE
    // ==========================================

    const saveStarted = useRef(false);

    useEffect(() => {
        const user = auth.currentUser;

        if (
            !user?.uid ||
            !categoryName ||
            !result ||
            result.success !== true ||
            saveStarted.current
        ) {
            return;
        }

        async function saveScreening() {
            saveStarted.current = true;

            try {
                const userId = user.uid;

                // Exclude large annotated image from Firestore.
                const {
                    annotated_image,
                    ...resultForFirestore
                } = result;

                const batch = writeBatch(db);

                const screeningRef = doc(
                    collection(db, "users", userId, "screenings")
                );

                const reportRef = doc(
                    collection(db, "users", userId, "reports")
                );

                const activityRef = doc(
                    collection(db, "users", userId, "activities")
                );

                batch.set(screeningRef, {
                    category: categoryName,
                    result: resultForFirestore,
                    model: result.model || "AI screening model",
                    createdAt: serverTimestamp(),
                });

                batch.set(reportRef, {
                    screeningId: screeningRef.id,
                    category: categoryName,
                    title: `${categoryName} screening report`,
                    result: resultForFirestore,
                    createdAt: serverTimestamp(),
                });

                batch.set(activityRef, {
                    type: "screening",
                    title: `${categoryName} screening completed`,
                    description: `${categoryName} screening result`,
                    screeningId: screeningRef.id,
                    createdAt: serverTimestamp(),
                });

                await batch.commit();

                console.log(
                    "Screening and report saved successfully:",
                    screeningRef.id
                );

            } catch (error) {
                saveStarted.current = false;

                console.error(
                    "Firestore screening save error:",
                    error
                );
            }
        }

        saveScreening();

    }, [categoryName, result]);


    // ==========================================
    // CATEGORY INFORMATION
    // ==========================================

    const category = categories.find(
        (item) => item.name === categoryName
    );

    const name = category?.name?.toLowerCase() || "";

    if (!category || !result) {
        return (
            <AppLayout>
                <PageHeading
                    eyebrow="SCREENING REPORT"
                    title="Result unavailable"
                    subtitle="No screening result was found."
                />

                <div className="panel">
                    <p className="muted">
                        Please complete a screening first.
                    </p>

                    <button
                        className="btn btn-primary"
                        onClick={() => navigate("/screening")}
                    >
                        Start screening
                    </button>
                </div>
            </AppLayout>
        );
    }


    const isDiabetes = name.includes("diabetes");
    const isMetabolic = name.includes("metabolic");
    const isKidney = name.includes("kidney");
    const isLiver = name.includes("liver");
    const isEye = name.includes("eye");
    const isRespiratory = name.includes("respiratory");
    const isSkin = name.includes("skin");
    const isDental = name.includes("dental");


    // ==========================================
    // BACK AND NEW SCREENING NAVIGATION
    // ==========================================

    const handleBack = () => {
        if (isDiabetes) {
            navigate("/screening/diabetes", {
                state: { categoryName: category.name },
            });
        } else if (isMetabolic) {
            navigate("/screening/metabolic", {
                state: { categoryName: category.name },
            });
        } else if (isKidney) {
            navigate("/screening/kidney", {
                state: { categoryName: category.name },
            });
        } else if (isLiver) {
            navigate("/screening/liver", {
                state: { categoryName: category.name },
            });
        } else {
            navigate("/screening/upload", {
                state: { categoryName: category.name },
            });
        }
    };


    const handleNewScreening = () => {
        navigate("/screening");
    };


    // ==========================================
    // EYE RESULTS
    // ==========================================

    if (isEye) {
        const eyeResults = result.screening_results || [];
        const positiveFindings = result.positive_predictions || [];

        const valid =
            result.success === true &&
            eyeResults.length === 8 &&
            eyeResults.every(
                (item) =>
                    typeof item.condition === "string" &&
                    Number.isFinite(Number(item.percentage)) &&
                    Number(item.percentage) >= 0 &&
                    Number(item.percentage) <= 100 &&
                    typeof item.positive === "boolean"
            ) &&
            positiveFindings.every(
                (item) =>
                    Number.isFinite(Number(item.percentage)) &&
                    Number(item.percentage) >= 0 &&
                    Number(item.percentage) <= 100
            );

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Eye Screening Results"
                    subtitle="AI-generated screening scores for eight eye conditions."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            EYE SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={
                            positiveFindings.length
                                ? `${positiveFindings.length} condition(s) flagged`
                                : "No conditions flagged"
                        }
                        subtitle={`Model: ${result.model || "Eye model"}`}
                        abnormal={positiveFindings.length > 0}
                    />

                    <h3 className="probability-heading">
                        Flagged conditions
                    </h3>

                    {positiveFindings.length > 0 ? (
                        <div className="eye-findings-list">
                            {positiveFindings.map((item, index) => (
                                <div
                                    className="notice warning"
                                    key={item.code || index}
                                >
                                    <AlertTriangle size={17} />

                                    <span>
                                        <strong>{item.condition}</strong>
                                        {" — "}
                                        {Number(item.percentage).toFixed(2)}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="muted">
                            No conditions were flagged at the configured
                            model threshold.
                        </p>
                    )}

                    <h3 className="probability-heading">
                        All screening probabilities
                    </h3>

                    <div className="eye-results-grid">
                        {eyeResults.map((item, index) => (
                            <div
                                className="eye-result-card"
                                key={item.code || index}
                                style={{
                                    padding: "16px",
                                    marginBottom: "12px",
                                    border: "1px solid var(--border-color, #ddd)",
                                    borderRadius: "12px",
                                }}
                            >
                                <ProbabilityBar
                                    label={item.condition}
                                    percentage={item.percentage}
                                    abnormal={item.positive}
                                />

                                <p className="muted">
                                    {item.positive
                                        ? "Flagged by model"
                                        : "Not flagged by model"}
                                </p>
                            </div>
                        ))}
                    </div>

                    {Number.isFinite(Number(result.threshold)) && (
                        <p className="muted">
                            Prediction threshold:{" "}
                            {(Number(result.threshold) * 100).toFixed(0)}%
                        </p>
                    )}

                    <Disclaimer>
                        Research screening predictions only. These results
                        are not a medical diagnosis. Consult a qualified
                        eye-care professional for clinical evaluation.
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to upload
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // RESPIRATORY RESULTS
    // ==========================================

    if (isRespiratory) {
        const predictions = result.predictions || [];

        const valid =
            result.success === true &&
            predictions.length === 5 &&
            predictions.every(
                (item) =>
                    typeof item.disease === "string" &&
                    Number.isFinite(Number(item.probability_percent)) &&
                    Number(item.probability_percent) >= 0 &&
                    Number(item.probability_percent) <= 100 &&
                    typeof item.screening_result === "string"
            );

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const flagged = predictions.filter(
            (item) => item.screening_result === "Positive"
        );

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Respiratory Screening Results"
                    subtitle="AI-generated screening scores for five respiratory findings."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            RESPIRATORY SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={
                            flagged.length
                                ? `${flagged.length} finding(s) flagged`
                                : "No findings flagged"
                        }
                        subtitle={`Model: ${result.model || "Respiratory model"}`}
                        abnormal={flagged.length > 0}
                    />

                    <h3 className="probability-heading">
                        Respiratory findings
                    </h3>

                    <div className="eye-results-grid">
                        {predictions.map((item) => {
                            const positive =
                                item.screening_result === "Positive";

                            return (
                                <div
                                    className="eye-result-card"
                                    key={item.disease}
                                    style={{
                                        padding: "16px",
                                        marginBottom: "12px",
                                        border: "1px solid var(--border-color, #ddd)",
                                        borderRadius: "12px",
                                    }}
                                >
                                    <ProbabilityBar
                                        label={item.disease}
                                        percentage={item.probability_percent}
                                        abnormal={positive}
                                    />

                                    <p className="muted">
                                        {positive
                                            ? "Flagged by model"
                                            : "Not flagged by model"}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <p className="muted">
                        Prediction threshold: 50%
                    </p>

                    <Disclaimer>
                        Research screening predictions only. Model scores
                        are not clinically calibrated probabilities and
                        are not a medical diagnosis. Consult a qualified
                        healthcare professional.
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to upload
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // DIABETES RESULTS
    // ==========================================

    if (isDiabetes) {
        const prediction = result.prediction;

        const percentage = Number(prediction?.percentage);
        const threshold = Number(prediction?.threshold);

        const valid =
            result.success === true &&
            prediction &&
            [0, 1].includes(prediction.class) &&
            Number.isFinite(percentage) &&
            percentage >= 0 &&
            percentage <= 100 &&
            Number.isFinite(threshold) &&
            threshold >= 0 &&
            threshold <= 1 &&
            typeof prediction.result === "string";

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const elevated = prediction.class === 1;

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Diabetes Screening Results"
                    subtitle="Your AI-based diabetes screening estimate is displayed below."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            DIABETES SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={prediction.result}
                        subtitle={`Model: ${result.model || "Tuned XGBoost"}`}
                        abnormal={elevated}
                    />

                    <div className="result-details">
                        <div className="result-detail-card">
                            <span>Screening score</span>
                            <strong>{percentage.toFixed(2)}%</strong>
                        </div>

                        <div className="result-detail-card">
                            <span>Decision threshold</span>
                            <strong>
                                {(threshold * 100).toFixed(2)}%
                            </strong>
                        </div>
                    </div>

                    <h3 className="probability-heading">
                        Screening probability
                    </h3>

                    <ProbabilityBar
                        label="Estimated model score"
                        percentage={percentage}
                        abnormal={elevated}
                    />

                    <div className="notice warning">
                        <AlertTriangle size={17} />

                        <span>
                            {elevated
                                ? "The model has flagged an elevated diabetes screening risk. This does not confirm that you have diabetes."
                                : "The model has not flagged elevated diabetes screening risk at the configured threshold. This does not rule out diabetes."}
                        </span>
                    </div>

                    <Disclaimer>
                        {result.notice || ""}
                        {" "}
                        {result.limitations || ""}
                        {" "}
                        This is a research screening estimate, not a
                        medical diagnosis.
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to assessment
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // KIDNEY RESULTS
    // ==========================================

    if (isKidney) {
        const probability = Number(result.ckd_probability);
        const percentage = Number(result.ckd_probability_percent);
        const threshold = Number(result.threshold);

        const valid =
            result.success === true &&
            ["ckd", "notckd"].includes(
                String(result.prediction).toLowerCase()
            ) &&
            typeof result.result === "string" &&
            Number.isFinite(probability) &&
            probability >= 0 &&
            probability <= 1 &&
            Number.isFinite(percentage) &&
            percentage >= 0 &&
            percentage <= 100 &&
            Number.isFinite(threshold) &&
            threshold >= 0 &&
            threshold <= 1;

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const detected =
            String(result.prediction).toLowerCase() === "ckd";

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Kidney Screening Results"
                    subtitle="Your AI-based kidney screening estimate is displayed below."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            KIDNEY SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={result.result}
                        subtitle={`Model: ${result.model || "SVM"}`}
                        abnormal={detected}
                    />

                    <div className="result-details">
                        <div className="result-detail-card">
                            <span>CKD screening score</span>
                            <strong>{percentage.toFixed(2)}%</strong>
                        </div>

                        <div className="result-detail-card">
                            <span>Decision threshold</span>
                            <strong>
                                {(threshold * 100).toFixed(2)}%
                            </strong>
                        </div>
                    </div>

                    <h3 className="probability-heading">
                        CKD screening probability
                    </h3>

                    <ProbabilityBar
                        label="Estimated CKD score"
                        percentage={percentage}
                        abnormal={detected}
                    />

                    <div className="notice warning">
                        <AlertTriangle size={17} />

                        <span>
                            {detected
                                ? "The model has flagged a possible CKD risk. This does not confirm chronic kidney disease."
                                : "The model has not flagged CKD at its configured threshold. This does not rule out kidney disease."}
                        </span>
                    </div>

                    <Disclaimer>
                        {result.message ||
                            "This is an AI screening estimate, not a medical diagnosis. Consult a qualified healthcare professional for evaluation."}
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to assessment
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // LIVER RESULTS
    // ==========================================

    if (isLiver) {
        const probability = Number(result.disease_probability);
        const prediction = Number(result.prediction);

        const valid =
            result.success === true &&
            result.model_status === "success" &&
            [0, 1].includes(prediction) &&
            Number.isFinite(probability) &&
            probability >= 0 &&
            probability <= 100 &&
            typeof result.result === "string";

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const abnormal = prediction === 1;

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Liver Screening Results"
                    subtitle="Your machine-learning-based liver screening estimate is displayed below."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            LIVER SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={result.result}
                        subtitle={`Model: ${result.model || "Random Forest"}`}
                        abnormal={abnormal}
                    />

                    <div className="result-details">
                        <div className="result-detail-card">
                            <span>Disease probability</span>
                            <strong>{probability.toFixed(2)}%</strong>
                        </div>

                        <div className="result-detail-card">
                            <span>Prediction class</span>
                            <strong>Class {prediction}</strong>
                        </div>
                    </div>

                    <h3 className="probability-heading">
                        Liver disease probability
                    </h3>

                    <ProbabilityBar
                        label="Estimated liver disease probability"
                        percentage={probability}
                        abnormal={abnormal}
                    />

                    <div className="notice warning">
                        <AlertTriangle size={17} />

                        <span>
                            {abnormal
                                ? "The model has flagged a possible liver disease risk. This does not confirm liver disease."
                                : "The model has not flagged liver disease according to its prediction. This does not rule out liver disease."}
                        </span>
                    </div>

                    <Disclaimer>
                        {result.disclaimer ||
                            "This is an experimental machine learning prediction, not a medical diagnosis. Consult a qualified healthcare professional."}
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to assessment
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // SKIN RESULTS
    // ==========================================

    if (isSkin) {
        const prediction = String(result.prediction || "").toLowerCase();
        const confidence = Number(result.confidence);
        const probabilities = result.probabilities || {};
        const expectedClasses = Object.keys(SKIN_CLASS_LABELS);

        const valid =
            result.success === true &&
            expectedClasses.includes(prediction) &&
            typeof result.disease === "string" &&
            Number.isFinite(confidence) &&
            confidence >= 0 &&
            confidence <= 100 &&
            expectedClasses.every(
                (className) =>
                    Number.isFinite(Number(probabilities[className])) &&
                    Number(probabilities[className]) >= 0 &&
                    Number(probabilities[className]) <= 100
            );

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const rankedProbabilities = expectedClasses
            .map((className) => ({
                code: className,
                label: SKIN_CLASS_LABELS[className],
                percentage: Number(probabilities[className]),
            }))
            .sort((a, b) => b.percentage - a.percentage);

        const potentiallyConcerning = ["akiec", "bcc", "mel"].includes(prediction);

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Skin Screening Results"
                    subtitle="AI-generated skin lesion classification scores are displayed below."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            SKIN SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={result.disease}
                        subtitle={`Predicted class: ${prediction.toUpperCase()} · Model: ${result.model || "EfficientNetB0"}`}
                        abnormal={potentiallyConcerning}
                    />

                    <div className="result-details">
                        <div className="result-detail-card">
                            <span>Top prediction confidence</span>
                            <strong>{confidence.toFixed(2)}%</strong>
                        </div>

                        <div className="result-detail-card">
                            <span>Predicted class</span>
                            <strong>{prediction.toUpperCase()}</strong>
                        </div>
                    </div>

                    <h3 className="probability-heading">
                        Skin lesion class probabilities
                    </h3>

                    <div className="eye-results-grid">
                        {rankedProbabilities.map((item) => (
                            <div
                                className="eye-result-card"
                                key={item.code}
                                style={{
                                    padding: "16px",
                                    marginBottom: "12px",
                                    border: "1px solid var(--border-color, #ddd)",
                                    borderRadius: "12px",
                                }}
                            >
                                <ProbabilityBar
                                    label={`${item.label} (${item.code.toUpperCase()})`}
                                    percentage={item.percentage}
                                    abnormal={item.code === prediction && potentiallyConcerning}
                                />
                                {item.code === prediction && (
                                    <p className="muted">
                                        Highest model score / predicted class
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="notice warning">
                        <AlertTriangle size={17} />
                        <span>
                            This model classifies the uploaded image into one of seven skin-lesion categories. Its output is not a confirmed diagnosis. A dermatologist should examine any suspicious, changing, bleeding, or concerning skin lesion.
                        </span>
                    </div>

                    <Disclaimer>
                        {result.message ||
                            "This is an AI screening result, not a medical diagnosis. Please consult a qualified dermatologist for evaluation."}
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to upload
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // METABOLIC RESULTS
    // ==========================================

    if (isMetabolic) {
        const prediction = Number(result.prediction);
        const probability = Number(result.risk_probability_percent);
        const threshold = Number(result.threshold);
        const thresholdPercent = Number(result.threshold_percent);

        const valid =
            result.success === true &&
            [0, 1].includes(prediction) &&
            typeof result.result === "string" &&
            ["Healthy", "At Risk"].includes(result.result) &&
            Number.isFinite(probability) &&
            probability >= 0 &&
            probability <= 100 &&
            Number.isFinite(threshold) &&
            threshold >= 0 &&
            threshold <= 1;

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const atRisk = prediction === 1;
        const displayedThreshold = Number.isFinite(thresholdPercent)
            ? thresholdPercent
            : threshold * 100;

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Metabolic Screening Results"
                    subtitle="Your experimental AI-based metabolic risk screening estimate is displayed below."
                />

                <div className="panel screening-result-panel">
                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Prediction completed
                        </div>

                        <span className="eyebrow">
                            METABOLIC SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={result.result}
                        subtitle={`Model: ${result.model || "XGBoost"}`}
                        abnormal={atRisk}
                    />

                    <div className="result-details">
                        <div className="result-detail-card">
                            <span>Estimated risk score</span>
                            <strong>{probability.toFixed(2)}%</strong>
                        </div>

                        <div className="result-detail-card">
                            <span>Decision threshold</span>
                            <strong>{displayedThreshold.toFixed(2)}%</strong>
                        </div>
                    </div>

                    <h3 className="probability-heading">
                        Metabolic risk screening score
                    </h3>

                    <ProbabilityBar
                        label="Estimated model risk score"
                        percentage={probability}
                        abnormal={atRisk}
                    />

                    <div className="notice warning">
                        <AlertTriangle size={17} />
                        <span>
                            {atRisk
                                ? "The model has flagged an increased metabolic risk pattern. This result does not confirm a metabolic disease."
                                : "The model has not flagged increased metabolic risk at its configured threshold. This does not rule out a metabolic condition."}
                        </span>
                    </div>

                    <Disclaimer>
                        {result.message ||
                            "This is an experimental machine learning screening result, not a medical diagnosis. Consult a qualified healthcare professional for evaluation."}
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to assessment
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // DENTAL RESULTS
    // ==========================================

    if (isDental) {
        const detections = result.detections || {};

        // Only disease detections are displayed.
        // Quadrant and Enumeration remain hidden.
        const diseaseDetections = Array.isArray(detections.disease)
            ? detections.disease
            : [];

        const imageDimensions = result.image_dimensions;

        const valid =
            result.success === true &&
            Array.isArray(detections.disease) &&
            typeof result.annotated_image === "string" &&
            result.annotated_image.startsWith("data:image/") &&
            imageDimensions &&
            Number(imageDimensions.width) > 0 &&
            Number(imageDimensions.height) > 0 &&
            diseaseDetections.every(
                (item) =>
                    typeof item.class_name === "string" &&
                    Number.isFinite(Number(item.confidence)) &&
                    Number(item.confidence) >= 0 &&
                    Number(item.confidence) <= 100 &&
                    item.bbox &&
                    ["x1", "y1", "x2", "y2"].every(
                        (key) => Number.isFinite(Number(item.bbox[key]))
                    )
            );

        if (!valid) {
            return (
                <InvalidResult
                    navigate={navigate}
                    categoryName={category.name}
                />
            );
        }

        const diseaseCount = diseaseDetections.length;

        // Group detections by disease class for a compact summary.
        const diseaseSummary = diseaseDetections.reduce(
            (summary, item) => {
                summary[item.class_name] =
                    (summary[item.class_name] || 0) + 1;

                return summary;
            },
            {}
        );

        return (
            <AppLayout>
                <PageHeading
                    eyebrow="STEP 3 OF 3"
                    title="Dental Screening Results"
                    subtitle="AI-based analysis of the uploaded dental X-ray."
                />

                <div className="panel screening-result-panel">

                    <div className="result-status">
                        <div className="next-step">
                            <CheckCircle size={17} />
                            Analysis completed
                        </div>

                        <span className="eyebrow">
                            DENTAL SCREENING
                        </span>
                    </div>

                    <ResultBanner
                        title={
                            diseaseCount > 0
                                ? `${diseaseCount} finding(s) flagged`
                                : "No findings flagged"
                        }
                        subtitle="Dental disease screening model"
                        abnormal={diseaseCount > 0}
                    />

                    {/* DISEASE COUNT */}

                    <div className="result-details">
                        <div className="result-detail-card">
                            <span>Disease findings</span>
                            <strong>{diseaseCount}</strong>
                        </div>

                        <div className="result-detail-card">
                            <span>Image dimensions</span>
                            <strong>
                                {imageDimensions.width} × {imageDimensions.height}
                            </strong>
                        </div>
                    </div>

                    {/* ANNOTATED X-RAY */}

                    <h3 className="probability-heading">
                        Annotated dental X-ray
                    </h3>

                    <div
                        style={{
                            width: "100%",
                            overflow: "hidden",
                            borderRadius: "12px",
                            border: "1px solid var(--border-color, #ddd)",
                            background: "#111",
                            marginBottom: "20px",
                        }}
                    >
                        <img
                            src={result.annotated_image}
                            alt="Dental X-ray with disease detection boxes"
                            style={{
                                display: "block",
                                width: "100%",
                                height: "auto",
                                maxHeight: "650px",
                                objectFit: "contain",
                            }}
                        />
                    </div>

                    {/* DISEASE SUMMARY */}

                    <h3 className="probability-heading">
                        Disease summary
                    </h3>

                    {diseaseCount > 0 ? (
                        <div className="eye-results-grid">
                            {Object.entries(diseaseSummary).map(
                                ([disease, count]) => (
                                    <div
                                        className="eye-result-card"
                                        key={disease}
                                        style={{
                                            padding: "16px",
                                            marginBottom: "12px",
                                            border: "1px solid var(--border-color, #ddd)",
                                            borderRadius: "12px",
                                        }}
                                    >
                                        <div className="probability-label">
                                            <strong>{disease}</strong>
                                            <strong>{count} finding(s)</strong>
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    ) : (
                        <p className="muted">
                            No findings were flagged by the model at the
                            configured confidence threshold. This does not
                            rule out dental conditions.
                        </p>
                    )}

                    {/* INDIVIDUAL DISEASE DETECTIONS */}

                    {diseaseCount > 0 && (
                        <>
                            <h3 className="probability-heading">
                                Detected findings
                            </h3>

                            <div className="eye-results-grid">
                                {diseaseDetections.map((item, index) => (
                                    <div
                                        className="eye-result-card"
                                        key={`${item.class_name}-${index}`}
                                        style={{
                                            padding: "16px",
                                            marginBottom: "12px",
                                            border: "1px solid var(--border-color, #ddd)",
                                            borderRadius: "12px",
                                        }}
                                    >
                                        <ProbabilityBar
                                            label={item.class_name}
                                            percentage={item.confidence}
                                            abnormal
                                        />

                                        <p className="muted">
                                            Detection {index + 1}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {/* MODEL INFORMATION */}

                    <p className="muted">
                        Model:{" "}
                        {result.models?.disease || "YOLO Dental Disease V2"}
                    </p>

                    <p className="muted">
                        Configured confidence threshold:{" "}
                        {Number(
                            result.confidence_thresholds?.disease ?? 0.25
                        ) * 100}%
                    </p>

                    <Disclaimer>
                        Research screening output only. These predictions
                        are not a medical diagnosis. A qualified dental
                        professional must evaluate the X-ray and confirm
                        any findings.
                    </Disclaimer>

                    <div className="form-actions result-actions">
                        <button
                            className="btn btn-light"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={15} />
                            Back to upload
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleNewScreening}
                        >
                            <RotateCcw size={15} />
                            New screening
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }


    // ==========================================
    // BONE & JOINT RESULTS
    // ==========================================

    const confidence = Number(result.confidence);
    const normalProbability = Number(result.probabilities?.normal);
    const abnormalProbability = Number(result.probabilities?.abnormal);

    const validBone =
        Number.isFinite(confidence) &&
        confidence >= 0 &&
        confidence <= 100 &&
        Number.isFinite(normalProbability) &&
        normalProbability >= 0 &&
        normalProbability <= 100 &&
        Number.isFinite(abnormalProbability) &&
        abnormalProbability >= 0 &&
        abnormalProbability <= 100 &&
        typeof result.prediction === "string";

    if (!validBone) {
        return (
            <InvalidResult
                navigate={navigate}
                categoryName={category.name}
            />
        );
    }

    const abnormal = result.prediction === "Abnormal";

    return (
        <AppLayout>
            <PageHeading
                eyebrow="STEP 3 OF 3"
                title="Screening Results"
                subtitle="Your AI screening output is displayed below."
            />

            <div className="panel screening-result-panel">
                <div className="result-status">
                    <div className="next-step">
                        <CheckCircle size={17} />
                        Prediction completed
                    </div>

                    <span className="eyebrow">
                        {category.name.toUpperCase()}
                    </span>
                </div>

                <ResultBanner
                    title={result.prediction}
                    subtitle={`Model confidence: ${confidence.toFixed(2)}%`}
                    abnormal={abnormal}
                />

                <div className="result-details">
                    <div className="result-detail-card">
                        <span>Confidence score</span>
                        <strong>{confidence.toFixed(2)}%</strong>
                    </div>

                    <div className="result-detail-card">
                        <span>Model name</span>
                        <strong>{result.model || "Not specified"}</strong>
                    </div>
                </div>

                <h3 className="probability-heading">
                    Prediction probabilities
                </h3>

                <ProbabilityBar
                    label="Normal probability"
                    percentage={normalProbability}
                />

                <ProbabilityBar
                    label="Abnormal probability"
                    percentage={abnormalProbability}
                    abnormal
                />

                <Disclaimer />

                <div className="form-actions result-actions">
                    <button
                        className="btn btn-light"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={15} />
                        Back to upload
                    </button>

                    <button
                        className="btn btn-primary"
                        onClick={handleNewScreening}
                    >
                        <RotateCcw size={15} />
                        New screening
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
