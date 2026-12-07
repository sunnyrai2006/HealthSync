
import React, { useEffect, useState } from "react";
import { ChevronDown, Save, X, User, Activity } from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";

import { auth, db } from "../firebase";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
} from "firebase/firestore";

const sections = [
    "Personal information",
    "Contact details",
    "Health preferences",
    "Dietary preferences",
    "Privacy and security",
    "Notification settings",
];

export default function Profile() {
    const user = auth.currentUser;

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        age: "",
        gender: "",
        height: "",
        weight: "",
    });

    // Calculate BMI
    const heightValue = Number(formData.height);
    const weightValue = Number(formData.weight);

    const bmi =
        heightValue > 0 && weightValue > 0
            ? (
                weightValue /
                Math.pow(heightValue / 100, 2)
            ).toFixed(1)
            : "";

    // Load user profile from Firestore
    useEffect(() => {
        async function loadProfile() {
            if (!user) {
                setError("Please log in to view your profile.");
                setLoading(false);
                return;
            }

            try {
                const profileRef = doc(db, "users", user.uid);
                const profileSnapshot = await getDoc(profileRef);

                if (profileSnapshot.exists()) {
                    const data = profileSnapshot.data();

                    setFormData({
                        fullName:
                            data.fullName || user.displayName || "",
                        email: user.email || "",
                        age: data.age?.toString() || "",
                        gender: data.gender || "",
                        height: data.height?.toString() || "",
                        weight: data.weight?.toString() || "",
                    });
                } else {
                    setFormData({
                        fullName: user.displayName || "",
                        email: user.email || "",
                        age: "",
                        gender: "",
                        height: "",
                        weight: "",
                    });
                }
            } catch (err) {
                console.error("Profile loading error:", err);
                setError("Unable to load your profile.");
            } finally {
                setLoading(false);
            }
        }

        loadProfile();
    }, [user]);

    // Handle input changes
    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    // Save profile changes
    async function handleSave(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!user) {
            setError("Please log in again.");
            return;
        }

        const age = Number(formData.age);
        const height = Number(formData.height);
        const weight = Number(formData.weight);

        if (!formData.fullName.trim()) {
            setError("Please enter your full name.");
            return;
        }

        if (
            !formData.age ||
            age < 1 ||
            age > 120
        ) {
            setError("Please enter a valid age.");
            return;
        }

        if (
            !formData.height ||
            height < 50 ||
            height > 250
        ) {
            setError("Please enter a valid height.");
            return;
        }

        if (
            !formData.weight ||
            weight < 2 ||
            weight > 500
        ) {
            setError("Please enter a valid weight.");
            return;
        }

        if (!formData.gender) {
            setError("Please select your gender.");
            return;
        }

        try {
            setSaving(true);

            const profileRef = doc(db, "users", user.uid);

            await setDoc(
                profileRef,
                {
                    uid: user.uid,
                    fullName: formData.fullName.trim(),
                    email: user.email,
                    age,
                    gender: formData.gender,
                    height,
                    weight,
                    bmi: Number(
                        (
                            weight /
                            Math.pow(height / 100, 2)
                        ).toFixed(1)
                    ),
                    profileCompleted: true,
                    updatedAt: serverTimestamp(),
                },
                { merge: true }
            );

            setEditing(false);
            setSuccess("Your profile has been updated successfully.");

        } catch (err) {
            console.error("Profile saving error:", err);
            setError("Unable to update your profile. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    // Cancel editing and reload saved values
    async function handleCancel() {
        setEditing(false);
        setError("");
        setSuccess("");

        if (!user) return;

        try {
            const profileRef = doc(db, "users", user.uid);
            const profileSnapshot = await getDoc(profileRef);

            if (profileSnapshot.exists()) {
                const data = profileSnapshot.data();

                setFormData({
                    fullName: data.fullName || user.displayName || "",
                    email: user.email || "",
                    age: data.age?.toString() || "",
                    gender: data.gender || "",
                    height: data.height?.toString() || "",
                    weight: data.weight?.toString() || "",
                });
            }
        } catch (err) {
            console.error("Profile reload error:", err);
            setError("Unable to reload your saved profile.");
        }
    }

    const avatarLetter =
        formData.fullName?.charAt(0)?.toUpperCase() || "U";

    return (
        <AppLayout>

            <PageHeading
                eyebrow="ACCOUNT SETTINGS"
                title="My Profile"
                subtitle="Manage your personal information and health details."
            />

            <div className="panel profile-panel">

                {/* Profile header */}
                <div className="profile-user">

                    <div className="avatar large">
                        {avatarLetter}
                    </div>

                    <div>
                        <h3>
                            {loading ? "Loading..." : formData.fullName || "Your Name"}
                        </h3>

                        <p>
                            {formData.email || "No email available"}
                        </p>
                    </div>

                    {!editing && (
                        <button
                            className="btn btn-light"
                            onClick={() => {
                                setEditing(true);
                                setError("");
                                setSuccess("");
                            }}
                            disabled={loading}
                        >
                            Edit profile
                        </button>
                    )}

                </div>

                {loading ? (
                    <p>Loading your profile information...</p>
                ) : (
                    <>

                        {/* Messages */}
                        {error && (
                            <div className="notice warning" role="alert">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="notice">
                                {success}
                            </div>
                        )}

                        {/* Personal and health information */}
                        <form onSubmit={handleSave}>

                            <details
                                className="profile-detail"
                                open
                            >
                                <summary>
                                    <span>
                                        <User size={16} />
                                        Personal information
                                    </span>
                                    <ChevronDown size={15} />
                                </summary>

                                <div className="profile-fields">

                                    <label>
                                        Full name

                                        <input
                                            type="text"
                                            name="fullName"
                                            value={formData.fullName}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            required
                                        />
                                    </label>

                                    <label>
                                        Email address

                                        <input
                                            type="email"
                                            value={formData.email}
                                            disabled
                                        />
                                    </label>

                                    <label>
                                        Age

                                        <input
                                            type="number"
                                            name="age"
                                            min="1"
                                            max="120"
                                            value={formData.age}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            required
                                        />
                                    </label>

                                    <label>
                                        Gender

                                        <select
                                            name="gender"
                                            value={formData.gender}
                                            onChange={handleChange}
                                            disabled={!editing}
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

                                    <label>
                                        Height (cm)

                                        <input
                                            type="number"
                                            name="height"
                                            min="50"
                                            max="250"
                                            step="0.1"
                                            value={formData.height}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            required
                                        />
                                    </label>

                                    <label>
                                        Weight (kg)

                                        <input
                                            type="number"
                                            name="weight"
                                            min="2"
                                            max="500"
                                            step="0.1"
                                            value={formData.weight}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            required
                                        />
                                    </label>

                                </div>
                            </details>

                            {/* Health information */}
                            <details
                                className="profile-detail"
                                open
                            >
                                <summary>
                                    <span>
                                        <Activity size={16} />
                                        Health information
                                    </span>
                                    <ChevronDown size={15} />
                                </summary>

                                <div className="profile-fields">

                                    <label>
                                        Calculated BMI

                                        <input
                                            type="text"
                                            value={bmi || "Not available"}
                                            disabled
                                        />
                                    </label>

                                </div>

                                <p>
                                    BMI is calculated automatically using
                                    your height and weight. It is a
                                    screening measure, not a diagnosis.
                                </p>
                            </details>

                            {/* Other settings */}
                            {sections
                                .filter(
                                    (section) =>
                                        section !== "Personal information"
                                )
                                .map((section) => (
                                    <details
                                        className="profile-detail"
                                        key={section}
                                    >
                                        <summary>
                                            {section}
                                            <ChevronDown size={15} />
                                        </summary>

                                        <p>
                                            {section} settings will be
                                            available in a future update.
                                        </p>
                                    </details>
                                ))}

                            {/* Save and cancel */}
                            {editing && (
                                <div className="profile-actions">

                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={saving}
                                    >
                                        <Save size={16} />

                                        {saving
                                            ? "Saving..."
                                            : "Save changes"}
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={handleCancel}
                                        disabled={saving}
                                    >
                                        <X size={16} />
                                        Cancel
                                    </button>

                                </div>
                            )}

                        </form>

                    </>
                )}

            </div>

        </AppLayout>
    );
}
