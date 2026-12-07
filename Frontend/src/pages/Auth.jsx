
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Activity, ArrowRight } from "lucide-react";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
} from "firebase/auth";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import Brand from "../components/Brand";

export default function Auth({ signup = false }) {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const formData = new FormData(event.currentTarget);

        const name = formData.get("name")?.trim();
        const email = formData.get("email")?.trim();
        const password = formData.get("password");
        const confirmPassword = formData.get("confirmPassword");

        if (signup && password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            if (signup) {
                const userCredential =
                    await createUserWithEmailAndPassword(
                        auth,
                        email,
                        password
                    );

                const user = userCredential.user;

                await updateProfile(user, {
                    displayName: name,
                });

                await setDoc(doc(db, "users", user.uid), {
                    uid: user.uid,
                    fullName: name,
                    email: user.email,
                    profileCompleted: false,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });

                navigate("/health-profile", { replace: true });
            } else {
                const userCredential =
                    await signInWithEmailAndPassword(
                        auth,
                        email,
                        password
                    );

                const user = userCredential.user;

                const profileRef = doc(db, "users", user.uid);
                const profileSnapshot = await getDoc(profileRef);

                if (
                    !profileSnapshot.exists() ||
                    profileSnapshot.data().profileCompleted !== true
                ) {
                    navigate("/health-profile", { replace: true });
                } else {
                    navigate("/app", { replace: true });
                }
            }
        } catch (err) {
            console.error("Authentication error:", err);

            switch (err.code) {
                case "auth/email-already-in-use":
                    setError("This email is already registered. Please log in.");
                    break;

                case "auth/invalid-email":
                    setError("Please enter a valid email address.");
                    break;

                case "auth/weak-password":
                    setError("Password should be at least 6 characters.");
                    break;

                case "auth/user-not-found":
                case "auth/invalid-credential":
                case "auth/wrong-password":
                    setError("Invalid email or password.");
                    break;

                case "auth/too-many-requests":
                    setError("Too many attempts. Please try again later.");
                    break;

                case "auth/network-request-failed":
                    setError("Network error. Please check your internet connection.");
                    break;

                default:
                    setError(err.message || "Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-brand">
                <Brand />
                <NavLink to="/">← Back to home</NavLink>
            </div>

            <div className="auth-wrap">
                <div className="auth-card">
                    <div className="auth-icon">
                        <Activity />
                    </div>

                    <span className="eyebrow">
                        {signup ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}
                    </span>

                    <h1>{signup ? "Join HealthAI" : "Welcome Back"}</h1>

                    <p>
                        {signup
                            ? "Create an account to begin your health journey."
                            : "Log in to continue your personal health journey."}
                    </p>

                    <form onSubmit={handleSubmit}>
                        {signup && (
                            <label>
                                Full name
                                <input
                                    type="text"
                                    name="name"
                                    required
                                    placeholder="Enter your name"
                                />
                            </label>
                        )}

                        <label>
                            Email address
                            <input
                                type="email"
                                name="email"
                                required
                                placeholder="you@example.com"
                            />
                        </label>

                        <label>
                            Password
                            <input
                                type="password"
                                name="password"
                                minLength="6"
                                required
                                placeholder="Enter your password"
                            />
                        </label>

                        {signup && (
                            <label>
                                Confirm password
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    minLength="6"
                                    required
                                    placeholder="Re-enter password"
                                />
                            </label>
                        )}

                        {error && (
                            <div className="notice warning" role="alert">
                                {error}
                            </div>
                        )}

                        <button
                            className="btn btn-primary full"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Please wait..."
                                : signup
                                    ? "Create account"
                                    : "Log in"}

                            {!loading && <ArrowRight size={15} />}
                        </button>
                    </form>

                    <div className="auth-switch">
                        {signup
                            ? "Already have an account?"
                            : "Don't have an account?"}
                        {" "}
                        <NavLink to={signup ? "/login" : "/signup"}>
                            {signup ? "Log in" : "Sign up"}
                        </NavLink>
                    </div>

                    <small className="disclaimer">
                        Your account is securely managed using Firebase.
                    </small>
                </div>

                <div className="auth-side">
                    <div className="auth-illustration">🩺</div>
                    <h2>Better Health<br />with AI</h2>
                    <p>
                        Simple tools to help you understand your health information.
                    </p>
                </div>
            </div>
        </div>
    );
}
