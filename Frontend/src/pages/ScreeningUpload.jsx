
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    UploadCloud,
    ArrowLeft,
    ArrowRight,
    AlertTriangle,
    Loader2,
    X,
    Image as ImageIcon,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import { categories } from "../data/categories";

import {
    predictBoneXray,
    predictEye,
    predictRespiratory,
    predictDental,
    predictSkin,
} from "../services/api";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = ["image/jpeg", "image/png"];

export default function ScreeningUpload() {
    const navigate = useNavigate();
    const location = useLocation();

    const categoryName = location.state?.categoryName;

    const category = categories.find(
        (item) => item.name === categoryName
    );

    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [previewUrl, setPreviewUrl] = useState("");

    // ==========================================
    // CATEGORY VALIDATION
    // ==========================================

    useEffect(() => {
        if (!category) {
            navigate("/screening", { replace: true });
        }
    }, [category, navigate]);

    // Diabetes uses a text-based questionnaire.
    useEffect(() => {
        if (category?.name.toLowerCase().includes("diabetes")) {
            navigate("/screening/diabetes", {
                replace: true,
                state: { categoryName: category.name },
            });
        }
    }, [category, navigate]);

    // ==========================================
    // IMAGE PREVIEW
    // ==========================================

    useEffect(() => {
        if (!file) {
            setPreviewUrl("");
            return;
        }

        const imageUrl = URL.createObjectURL(file);
        setPreviewUrl(imageUrl);

        return () => URL.revokeObjectURL(imageUrl);
    }, [file]);

    // ==========================================
    // FILE VALIDATION
    // ==========================================

    const handleFile = (selectedFile) => {
        if (!selectedFile) return;

        setError("");

        if (!ALLOWED_TYPES.includes(selectedFile.type)) {
            setError("Please upload a JPG, JPEG or PNG image.");
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            setError("Image size must not exceed 10 MB.");
            return;
        }

        setFile(selectedFile);
    };

    const handleFileChange = (event) => {
        handleFile(event.target.files?.[0]);
        event.target.value = "";
    };

    const handleDrop = (event) => {
        event.preventDefault();
        handleFile(event.dataTransfer.files?.[0]);
    };

    // ==========================================
    // CLEAR IMAGE
    // ==========================================

    const handleClear = () => {
        setFile(null);
        setError("");
    };

    // ==========================================
    // NAVIGATION
    // ==========================================

    const handleBack = () => {
        navigate("/screening", {
            state: { categoryName: category?.name },
        });
    };

    // ==========================================
    // ANALYZE IMAGE
    // ==========================================

    const handleAnalyze = async () => {
        if (!file) {
            setError("Please upload an image first.");
            return;
        }

        if (!category) {
            setError("Please select a screening category.");
            return;
        }

        setError("");
        setLoading(true);

        try {
            const selectedCategory = category.name.toLowerCase();

            let prediction;

            // EYE SCREENING
            if (selectedCategory.includes("eye")) {
                prediction = await predictEye(file);
            }

            // BONE AND JOINT SCREENING
            else if (selectedCategory.includes("bone")) {
                prediction = await predictBoneXray(file);
            }

            // RESPIRATORY SCREENING
            else if (selectedCategory.includes("respiratory")) {
                prediction = await predictRespiratory(file);
            }

            // DENTAL SCREENING
            else if (selectedCategory.includes("dental")) {
                prediction = await predictDental(file);
            }

            // SKIN SCREENING
            else if (selectedCategory.includes("skin")) {
                prediction = await predictSkin(file);
            }

            // OTHER CATEGORIES
            else {
                throw new Error(
                    "The selected screening model is not connected yet."
                );
            }

            // CHECK API RESPONSE
            if (!prediction || prediction.success !== true) {
                throw new Error(
                    prediction?.message ||
                    prediction?.detail ||
                    "The screening API returned an invalid response."
                );
            }

            // NAVIGATE TO RESULTS
            navigate("/screening/results", {
                state: {
                    categoryName: category.name,
                    result: prediction,
                },
            });

        } catch (err) {
            console.error("Screening prediction error:", err);

            setError(
                err.message || "Prediction failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!category) return null;

    // Diabetes page handles its own questionnaire.
    if (category.name.toLowerCase().includes("diabetes")) {
        return null;
    }

    // ==========================================
    // UI
    // ==========================================

    return (
        <AppLayout>
            <PageHeading
                eyebrow="STEP 2 OF 3"
                title="Image Upload"
                subtitle="Upload a clear medical image for screening."
            />

            <div className="panel screening-panel">

                {/* SELECTED CATEGORY */}

                <div className="selected-category">
                    <div>
                        <span className="eyebrow">
                            SELECTED CATEGORY
                        </span>

                        <h3>{category.name}</h3>
                    </div>

                    <button
                        className="btn btn-light"
                        onClick={handleBack}
                        disabled={loading}
                    >
                        <ArrowLeft size={14} />
                        Change category
                    </button>
                </div>

                {/* IMAGE UPLOAD */}

                <div className="upload-section">
                    <h3>Upload medical image</h3>

                    <p>
                        Upload a clear JPG, JPEG or PNG image.
                    </p>

                    <label
                        className="dropzone"
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={handleDrop}
                    >
                        {previewUrl ? (
                            <>
                                <img
                                    src={previewUrl}
                                    alt="Uploaded medical preview"
                                    className="upload-preview"
                                />

                                <b>{file.name}</b>

                                <span>
                                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                                </span>
                            </>
                        ) : (
                            <>
                                <UploadCloud size={32} />

                                <b>Choose an image to upload</b>

                                <span>
                                    Drag and drop or <u>browse files</u>
                                </span>

                                <small>
                                    JPG, JPEG, PNG · Maximum 10 MB
                                </small>
                            </>
                        )}

                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                            onChange={handleFileChange}
                            disabled={loading}
                        />
                    </label>

                    {/* SELECTED FILE */}

                    {file && (
                        <div className="selected-file">
                            <div>
                                <ImageIcon size={17} />
                                <span>{file.name}</span>
                            </div>

                            <button
                                type="button"
                                className="remove-file"
                                onClick={handleClear}
                                disabled={loading}
                                aria-label="Remove uploaded image"
                            >
                                <X size={17} />
                            </button>
                        </div>
                    )}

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
                            className="btn btn-light"
                            onClick={handleBack}
                            disabled={loading}
                        >
                            <ArrowLeft size={15} />
                            Back
                        </button>

                        <button
                            className="btn btn-light"
                            onClick={handleClear}
                            disabled={!file || loading}
                        >
                            Clear
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={handleAnalyze}
                            disabled={!file || loading}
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
                                    Analyze image
                                    <ArrowRight size={15} />
                                </>
                            )}
                        </button>

                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
