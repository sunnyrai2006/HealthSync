
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Calculator } from "lucide-react";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import Brand from "../components/Brand";

export default function HealthProfile({ onComplete }) {
    const navigate = useNavigate();

    const user = auth.currentUser;

    const [age, setAge] = useState("");
    const [gender, setGender] = useState("");
    const [height, setHeight] = useState("");
    const [weight, setWeight] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Convert input values into numbers
    const heightValue = Number(height);
    const weightValue = Number(weight);

    // Calculate BMI automatically
    const bmi =
        heightValue > 0 && weightValue > 0
            ? (
                weightValue /
                Math.pow(heightValue / 100, 2)
            ).toFixed(1)
            : "";

    // Save health profile
    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (!user) {
            navigate("/login", { replace: true });
            return;
        }

        // Validate age, height and weight
        if (
            !age ||
            Number(age) < 1 ||
            Number(age) > 120 ||
            !height ||
            heightValue < 50 ||
            heightValue > 250 ||
            !weight ||
            weightValue < 2 ||
            weightValue > 500
        ) {
            setError(
                "Please enter valid age, height and weight values."
            );
            return;
        }

        if (!gender) {
            setError("Please select your gender.");
            return;
        }

        try {
            setLoading(true);

            const profileRef = doc(db, "users", user.uid);

            // Get existing profile information
            const profileSnapshot = await getDoc(profileRef);

            const existingData = profileSnapshot.exists()
                ? profileSnapshot.data()
                : {};

            // Save profile to Firestore
            await setDoc(
                profileRef,
                {
                    uid: user.uid,
                    fullName:
                        user.displayName ||
                        existingData.fullName ||
                        "",
                    email: user.email,

                    age: Number(age),
                    gender,
                    height: heightValue,
                    weight: weightValue,
                    bmi: Number(bmi),

                    profileCompleted: true,

                    updatedAt: serverTimestamp(),
                },
                { merge: true }
            );

            // Update profile completion status in App.jsx
            onComplete?.();

            // Navigate to Dashboard
            navigate("/app", { replace: true });

        } catch (err) {
            console.error("Health profile error:", err);

            setError(
                "Unable to save your health profile. Please try again."
            );

        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            <div className="auth-brand">
                <Brand />
                <span>Health Profile Setup</span>
            </div>

            <div className="auth-wrap">

                <div className="auth-card">

                    <div className="auth-icon">
                        <Activity />
                    </div>

                    <span className="eyebrow">
                        PERSONAL HEALTH PROFILE
                    </span>

                    <h1>Let's know you better</h1>

                    <p>
                        Complete these basic details to personalize your
                        HealthAI experience.
                    </p>

                    <form onSubmit={handleSubmit}>

                        {/* Age */}
                        <label>
                            Age

                            <input
                                type="number"
                                min="1"
                                max="120"
                                value={age}
                                onChange={(e) =>
                                    setAge(e.target.value)
                                }
                                placeholder="Enter your age"
                                required
                            />
                        </label>

                        {/* Gender */}
                        <label>
                            Gender

                            <select
                                value={gender}
                                onChange={(e) =>
                                    setGender(e.target.value)
                                }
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

                                <option value="Other">
                                    Other
                                </option>

                                <option value="Prefer not to say">
                                    Prefer not to say
                                </option>
                            </select>
                        </label>

                        {/* Height */}
                        <label>
                            Height (cm)

                            <input
                                type="number"
                                min="50"
                                max="250"
                                step="0.1"
                                value={height}
                                onChange={(e) =>
                                    setHeight(e.target.value)
                                }
                                placeholder="e.g. 175"
                                required
                            />
                        </label>

                        {/* Weight */}
                        <label>
                            Weight (kg)

                            <input
                                type="number"
                                min="2"
                                max="500"
                                step="0.1"
                                value={weight}
                                onChange={(e) =>
                                    setWeight(e.target.value)
                                }
                                placeholder="e.g. 70"
                                required
                            />
                        </label>

                        {/* Automatic BMI calculation */}
                        {bmi && (
                            <div className="notice">
                                <Calculator size={18} />

                                <span>
                                    Your calculated BMI:{" "}
                                    <strong>{bmi}</strong>
                                </span>
                            </div>
                        )}

                        {/* Error message */}
                        {error && (
                            <div
                                className="notice warning"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}

                        {/* Submit button */}
                        <button
                            type="submit"
                            className="btn btn-primary full"
                            disabled={loading}
                        >
                            {loading
                                ? "Saving profile..."
                                : "Complete profile"}

                            {!loading && (
                                <ArrowRight size={15} />
                            )}
                        </button>

                    </form>

                    <small className="disclaimer">
                        Your information is stored securely in your
                        personal HealthAI profile. BMI is a screening
                        measure, not a diagnosis.
                    </small>

                </div>

                <div className="auth-side">

                    <div className="auth-illustration">
                        🩺
                    </div>

                    <h2>
                        Your health,
                        <br />
                        your journey.
                    </h2>

                    <p>
                        A few basic details help us personalize your
                        health screening experience.
                    </p>

                </div>

            </div>
        </div>
    );
}
