
import React, { useEffect, useState } from "react";
import {
    ClipboardList,
    Eye,
    Utensils,
    Activity,
    FileText,
    Loader2,
} from "lucide-react";

import {
    collection,
    getDocs,
    query,
    orderBy,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import ActivityRow from "../components/ActivityRow";

const filters = [
    { label: "All activity", value: "all" },
    { label: "Screenings", value: "screening" },
    { label: "Reports", value: "report" },
    { label: "Meal plans", value: "meal_plan" },
];

const activityIcons = {
    screening: Eye,
    report: FileText,
    meal_plan: Utensils,
    default: Activity,
};

function formatDate(timestamp) {
    if (!timestamp) return "Recently";

    const date = timestamp?.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "Recently";

    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
        return `Today, ${date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        })}`;
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export default function History() {
    const [activeFilter, setActiveFilter] = useState("all");
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const user = auth.currentUser;

        if (!user?.uid) {
            setLoading(false);
            return;
        }

        let active = true;

        async function loadHistory() {
            try {
                setLoading(true);
                setError("");

                const activitiesRef = collection(
                    db,
                    "users",
                    user.uid,
                    "activities"
                );

                const activityQuery = query(
                    activitiesRef,
                    orderBy("createdAt", "desc")
                );

                const snapshot = await getDocs(activityQuery);

                if (!active) return;

                const records = snapshot.docs.map((document) => {
                    const data = document.data();
                    const type = data.type || "default";

                    return {
                        id: document.id,
                        type,
                        Icon: activityIcons[type] || activityIcons.default,
                        title: data.title || "Activity",
                        description: data.description || "",
                        date: formatDate(data.createdAt),
                        tint:
                            type === "screening"
                                ? "pink"
                                : type === "meal_plan"
                                ? "purple"
                                : type === "report"
                                ? "green"
                                : undefined,
                    };
                });

                setActivities(records);
            } catch (err) {
                console.error("History loading error:", err);
                if (active) {
                    setError(
                        "Unable to load your history. Check your Firestore permissions."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        loadHistory();

        return () => {
            active = false;
        };
    }, []);

    const filteredActivities =
        activeFilter === "all"
            ? activities
            : activities.filter(
                  (activity) => activity.type === activeFilter
              );

    return (
        <AppLayout>
            <PageHeading
                eyebrow="YOUR RECORDS"
                title="My Health History"
                subtitle="Review your previous screenings and health activity."
            />

            <div className="panel">
                <div className="filter-row">
                    {filters.map((filter) => (
                        <button
                            key={filter.value}
                            type="button"
                            className={
                                activeFilter === filter.value
                                    ? "filter active"
                                    : "filter"
                            }
                            onClick={() => setActiveFilter(filter.value)}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="dashboard-loading">
                        <Loader2 size={22} className="spin" />
                        Loading your health history...
                    </div>
                ) : error ? (
                    <div className="notice warning">{error}</div>
                ) : filteredActivities.length > 0 ? (
                    filteredActivities.map((activity) => (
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
                        <ClipboardList size={26} />
                        <h3>No records found</h3>
                        <p>
                            Your health activities will appear here when
                            they are saved.
                        </p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
