
import React, { useEffect, useState } from "react";
import {
    Routes,
    Route,
    Navigate,
    Outlet,
} from "react-router-dom";

import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "./firebase";

// Pages
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import HealthProfile from "./pages/HealthProfile";

import Screening from "./pages/Screening";
import ScreeningUpload from "./pages/ScreeningUpload";
import ScreeningResults from "./pages/ScreeningResults";
import DiabetesScreening from "./pages/DiabetesScreening";
import KidneyScreening from "./pages/KidneyScreening";
import LiverScreening from "./pages/LiverScreening";
import MetabolicScreening from "./pages/MetabolicScreening";

import History from "./pages/History";
import MealPlan from "./pages/MealPlan";
import Profile from "./pages/Profile";
import Medicine from "./pages/Medicine";
import Disease from "./pages/Disease";
import Result from "./pages/Result";

// Checks whether the user is logged in
function AuthenticatedRoute({ user, loading }) {
    if (loading) {
        return (
            <div className="auth-page">
                Checking your session...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

// Checks whether the health profile is completed
function CompletedProfileRoute({ profileCompleted }) {
    if (!profileCompleted) {
        return <Navigate to="/health-profile" replace />;
    }

    return <Outlet />;
}

// Prevents logged-in users from opening login/signup pages
function PublicOnlyRoute({ user, loading, profileCompleted }) {
    if (loading) {
        return (
            <div className="auth-page">
                Checking your session...
            </div>
        );
    }

    if (user) {
        return (
            <Navigate
                to={profileCompleted ? "/app" : "/health-profile"}
                replace
            />
        );
    }

    return <Outlet />;
}

export default function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [profileCompleted, setProfileCompleted] = useState(false);

    // Check Firebase authentication and Firestore profile
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            async (currentUser) => {
                setUser(currentUser);

                if (!currentUser) {
                    setProfileCompleted(false);
                    setLoading(false);
                    return;
                }

                setLoading(true);

                try {
                    const profileRef = doc(
                        db,
                        "users",
                        currentUser.uid
                    );

                    const profileSnapshot = await getDoc(profileRef);

                    setProfileCompleted(
                        profileSnapshot.exists() &&
                        profileSnapshot.data().profileCompleted === true
                    );

                } catch (error) {
                    console.error("Profile status error:", error);
                    setProfileCompleted(false);

                } finally {
                    setLoading(false);
                }
            }
        );

        return () => unsubscribe();
    }, []);

    return (
        <Routes>

            {/* Public landing page */}
            <Route path="/" element={<Landing />} />

            {/* Login and Signup */}
            <Route
                element={
                    <PublicOnlyRoute
                        user={user}
                        loading={loading}
                        profileCompleted={profileCompleted}
                    />
                }
            >
                <Route path="/login" element={<Auth />} />
                <Route path="/signup" element={<Auth signup />} />
            </Route>

            {/* Routes requiring authentication */}
            <Route
                element={
                    <AuthenticatedRoute
                        user={user}
                        loading={loading}
                    />
                }
            >

                {/* Health profile setup */}
                <Route
                    path="/health-profile"
                    element={
                        profileCompleted ? (
                            <Navigate to="/app" replace />
                        ) : (
                            <HealthProfile
                                onComplete={() =>
                                    setProfileCompleted(true)
                                }
                            />
                        )
                    }
                />

                {/* Routes requiring a completed health profile */}
                <Route
                    element={
                        <CompletedProfileRoute
                            profileCompleted={profileCompleted}
                        />
                    }
                >

                    <Route path="/app" element={<Dashboard />} />

                    {/* General screening */}
                    <Route
                        path="/screening"
                        element={<Screening />}
                    />

                    {/* Image-based screening */}
                    <Route
                        path="/screening/upload"
                        element={<ScreeningUpload />}
                    />

                    {/* Screening results */}
                    <Route
                        path="/screening/results"
                        element={<ScreeningResults />}
                    />

                    {/* Diabetes screening */}
                    <Route
                        path="/screening/diabetes"
                        element={<DiabetesScreening />}
                    />

                    {/* Kidney screening */}
                    <Route
                        path="/screening/kidney"
                        element={<KidneyScreening />}
                    />

                    {/* Liver screening */}
                    <Route
                        path="/screening/liver"
                        element={<LiverScreening />}
                    />

                    {/* Metabolic screening */}
                    <Route
                        path="/screening/metabolic"
                        element={<MetabolicScreening />}
                    />

                    {/* Other application pages */}
                    <Route path="/history" element={<History />} />

                    <Route path="/meal-plan" element={<MealPlan />} />

                    <Route path="/profile" element={<Profile />} />

                    <Route path="/medicine" element={<Medicine />} />

                    <Route path="/disease" element={<Disease />} />

                    <Route path="/result" element={<Result />} />

                </Route>
            </Route>

            {/* Unknown routes */}
            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

        </Routes>
    );
}
