
import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";

import {
    ClipboardList,
    HeartPulse,
    Utensils,
    ShieldCheck,
    CalendarDays,
    ChevronDown,
    Eye,
    Pill,
    ArrowRight,
    Loader2,
    Activity,
} from "lucide-react";

import {
    collection,
    getDocs,
    query,
    orderBy,
    limit,
    where,
    Timestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import StatCard from "../components/StatCard";
import ActivityRow from "../components/ActivityRow";
import CategoryCard from "../components/CategoryCard";
import { categories } from "../data/categories";

// ==========================================
// ACTIVITY ICONS
// ==========================================

const activityIcons = {
    screening: Eye,
    report: ClipboardList,
    meal_plan: Utensils,
    medicine: Pill,
    default: Activity,
};

// ==========================================
// DATE FORMATTER
// ==========================================

function formatActivityDate(timestamp) {
    if (!timestamp) return "Recently";

    const date = timestamp?.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "Recently";
    }

    const now = new Date();

    const isToday =
        date.toDateString() === now.toDateString();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const isYesterday =
        date.toDateString() === yesterday.toDateString();

    if (isToday) {
        return `Today, ${date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        })}`;
    }

    if (isYesterday) {
        return "Yesterday";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

// ==========================================
// DATE RANGE HELPER
// ==========================================

function getStartDate(selectedRange) {
    const now = new Date();

    if (selectedRange === "Today") {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        return start;
    }

    const days = {
        "Last 7 days": 7,
        "Last 30 days": 30,
        "Last 90 days": 90,
    };

    if (days[selectedRange]) {
        const start = new Date(now);
        start.setDate(start.getDate() - days[selectedRange]);
        return start;
    }

    // All time
    return null;
}

// ==========================================
// DASHBOARD
// ==========================================

export default function Dashboard() {
    const user = auth.currentUser;

    const displayName =
        user?.displayName ||
        user?.email?.split("@")[0] ||
        "User";

    // ==========================================
    // FIRESTORE DATA STATES
    // ==========================================

    const [stats, setStats] = useState({
        screenings: 0,
        reports: 0,
        mealPlans: 0,
    });

    const [activities, setActivities] = useState([]);

    const [loading, setLoading] = useState(true);

    const [selectedRange, setSelectedRange] =
        useState("All time");

    const [showDateDropdown, setShowDateDropdown] =
        useState(false);

    const [dbError, setDbError] = useState("");

    // ==========================================
    // FETCH USER DASHBOARD DATA
    // ==========================================

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        let active = true;

        async function fetchDashboardData() {
            try {
                setLoading(true);
                setDbError("");

                const userId = user.uid;

                const startDate = getStartDate(selectedRange);

                const userCollection = (name) =>
                    collection(db, "users", userId, name);

                // Create a date-filtered query for each collection.
                const getFilteredData = (name) => {
                    const ref = userCollection(name);

                    if (!startDate) {
                        return getDocs(ref);
                    }

                    return getDocs(
                        query(
                            ref,
                            where(
                                "createdAt",
                                ">=",
                                Timestamp.fromDate(startDate)
                            )
                        )
                    );
                };

                // Fetch all dashboard information together.
                const [
                    screeningSnapshot,
                    reportSnapshot,
                    mealPlanSnapshot,
                    activitySnapshot,
                ] = await Promise.all([
                    getFilteredData("screenings"),

                    getFilteredData("reports"),

                    getFilteredData("mealPlans"),

                    getDocs(
                        query(
                            userCollection("activities"),
                            ...(startDate
                                ? [
                                      where(
                                          "createdAt",
                                          ">=",
                                          Timestamp.fromDate(startDate)
                                      ),
                                  ]
                                : []),
                            orderBy("createdAt", "desc"),
                            limit(5)
                        )
                    ),
                ]);

                if (!active) return;

                // Update dashboard statistics.
                setStats({
                    screenings: screeningSnapshot.size,
                    reports: reportSnapshot.size,
                    mealPlans: mealPlanSnapshot.size,
                });

                // Convert activity documents into UI data.
                const activityData = activitySnapshot.docs.map(
                    (document) => {
                        const data = document.data();

                        const type = data.type || "default";

                        return {
                            id: document.id,

                            Icon:
                                activityIcons[type] ||
                                activityIcons.default,

                            title: data.title || "Activity",

                            description: data.description || "",

                            date: formatActivityDate(data.createdAt),

                            tint:
                                type === "screening"
                                    ? "pink"
                                    : type === "meal_plan"
                                    ? "green"
                                    : undefined,
                        };
                    }
                );

                setActivities(activityData);

            } catch (error) {
                console.error(
                    "Dashboard Firestore error:",
                    error
                );

                if (active) {
                    setDbError(
                        "Unable to load dashboard information. Please check your Firestore data and permissions."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchDashboardData();

        return () => {
            active = false;
        };

    }, [user?.uid, selectedRange]);

    // ==========================================
    // DATE OPTIONS
    // ==========================================

    const dateOptions = [
        "All time",
        "Today",
        "Last 7 days",
        "Last 30 days",
        "Last 90 days",
    ];

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <AppLayout>
            <PageHeading
                eyebrow="YOUR HEALTH AT A GLANCE"
                title={<>Hi, {displayName} 👋</>}
                subtitle="Welcome back. Here's your personal health overview."
                action={
                    <div className="date-filter">
                        <button
                            className="btn btn-light"
                            type="button"
                            onClick={() =>
                                setShowDateDropdown(!showDateDropdown)
                            }
                        >
                            <CalendarDays size={15} />
                            {selectedRange}
                            <ChevronDown size={14} />
                        </button>

                        {showDateDropdown && (
                            <div className="date-dropdown">
                                {dateOptions.map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        className={`date-option ${
                                            selectedRange === option
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() => {
                                            setSelectedRange(option);
                                            setShowDateDropdown(false);
                                        }}
                                    >
                                        {option}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                }
            />

            {/* ==================================
                DASHBOARD STATISTICS
            ================================== */}

            <div className="stats-grid">
                <StatCard
                    Icon={ClipboardList}
                    label="Total screenings"
                    value={
                        loading
                            ? "..."
                            : String(stats.screenings).padStart(2, "0")
                    }
                    note="Your screening records"
                />

                <StatCard
                    Icon={HeartPulse}
                    label="Health reports"
                    value={
                        loading
                            ? "..."
                            : String(stats.reports).padStart(2, "0")
                    }
                    note="Saved health reports"
                    tint="green"
                />

                <StatCard
                    Icon={Utensils}
                    label="Meal plans"
                    value={
                        loading
                            ? "..."
                            : String(stats.mealPlans).padStart(2, "0")
                    }
                    note="Saved meal plans"
                    tint="purple"
                />

                <StatCard
                    Icon={ShieldCheck}
                    label="Health score"
                    value="N/A"
                    note="Not calculated yet"
                    tint="orange"
                />
            </div>

            {dbError && (
                <div className="notice warning">
                    {dbError}
                </div>
            )}

            {/* ==================================
                QUICK ACCESS
            ================================== */}

            <section className="section">
                <div className="section-title">
                    <div>
                        <h2>Quick access</h2>
                        <p>
                            Choose a screening category to get started
                        </p>
                    </div>

                    <NavLink
                        to="/screening"
                        className="text-link"
                    >
                        View all <ArrowRight size={14} />
                    </NavLink>
                </div>

                <div className="category-grid">
                    {categories.map((category) => (
                        <CategoryCard
                            key={category.name}
                            category={category}
                            link
                        />
                    ))}
                </div>
            </section>

            {/* ==================================
                RECENT ACTIVITY AND WELLNESS
            ================================== */}

            <div className="bottom-grid">
                <div className="panel">
                    <div className="panel-head">
                        <div>
                            <h3>Recent activity</h3>
                            <p>Your latest health updates</p>
                        </div>

                        <NavLink
                            to="/history"
                            className="text-link"
                        >
                            See history
                        </NavLink>
                    </div>

                    {loading ? (
                        <div className="dashboard-loading">
                            <Loader2 size={22} className="spin" />
                            Loading your activity...
                        </div>
                    ) : activities.length > 0 ? (
                        activities.map((activity) => (
                            <ActivityRow
                                key={activity.id}
                                Icon={activity.Icon}
                                title={activity.title}
                                description={activity.description}
                                date={activity.date}
                                tint={activity.tint}
                            />
                        ))
                    ) : (
                        <div className="dashboard-empty">
                            <Activity size={25} />

                            <h4>No recent activity</h4>

                            <p>
                                Your screening and meal-plan activities
                                will appear here.
                            </p>
                        </div>
                    )}
                </div>

                {/* WELLNESS SECTION */}

                <div className="panel wellness">
                    <div className="wellness-art">
                        <HeartPulse size={36} />
                    </div>

                    <span className="eyebrow">
                        WELLNESS TIP
                    </span>

                    <h3>Small steps, healthier you.</h3>

                    <p>
                        Stay hydrated, get enough sleep, and make
                        time for daily movement.
                    </p>

                    <NavLink
                        to="/disease"
                        className="btn btn-primary"
                    >
                        Explore health tips
                        <ArrowRight size={15} />
                    </NavLink>
                </div>
            </div>
        </AppLayout>
    );
}
