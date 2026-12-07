
import React, { useState } from "react";

import {
    Search,
    BookOpen,
    ArrowRight,
    ExternalLink,
    Loader2,
    AlertTriangle,
    ShieldCheck,
    ChevronDown,
    HeartPulse,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";

// In production, set VITE_DISEASE_API_URL in Vercel.
// Localhost is used only while running the Vite development server.
const DISEASE_API = (
    import.meta.env.VITE_DISEASE_API_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:8006" : "")
).replace(/\/+$/, "");

const conditions = [
    "Cataract",
    "Glaucoma",
    "Diabetes",
    "Hypertension",
    "Pneumonia",
    "Osteoarthritis",
];

function DiseaseCard({ disease, index }) {
    return (
        <article className="disease-result-card">

            <div className="disease-result-header">

                <div className={`disease-result-icon tint-${index % 4}`}>
                    <BookOpen size={23} />
                </div>

                <div className="disease-result-title">
                    <span className="disease-result-label">
                        HEALTH TOPIC {index + 1}
                    </span>

                    <h3>{disease.title}</h3>

                    <span className="disease-source-label">
                        <ShieldCheck size={13} />
                        MedlinePlus
                    </span>
                </div>

            </div>

            {disease.snippet && (
                <div className="disease-snippet">
                    {disease.snippet}
                </div>
            )}

            {disease.summary && (
                <details className="disease-details">

                    <summary>
                        <span>
                            Read full health overview
                        </span>

                        <ChevronDown
                            size={18}
                            className="disease-chevron"
                        />
                    </summary>

                    <div className="disease-summary">
                        {disease.summary}
                    </div>

                </details>
            )}

            {disease.also_called?.length > 0 && (
                <div className="disease-alternatives">
                    <span>Also called:</span>

                    {disease.also_called.map((name, i) => (
                        <span key={i} className="disease-tag">
                            {name}
                        </span>
                    ))}
                </div>
            )}

            {disease.categories?.length > 0 && (
                <div className="disease-categories">
                    {disease.categories.map((category, i) => (
                        <span key={i}>
                            {category}
                        </span>
                    ))}
                </div>
            )}

            {disease.url && (
                <a
                    href={disease.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="disease-read-link"
                >
                    Read on MedlinePlus
                    <ExternalLink size={15} />
                </a>
            )}

        </article>
    );
}

export default function Disease() {

    const [query, setQuery] = useState("");
    const [diseases, setDiseases] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searched, setSearched] = useState(false);

    async function searchDisease(searchTerm) {

        if (!searchTerm.trim()) {
            setError("Please enter a disease or health condition.");
            return;
        }

        try {
            if (!DISEASE_API) {
                throw new Error(
                    "Disease API URL is not configured. Add VITE_DISEASE_API_URL in Vercel."
                );
            }

            setLoading(true);
            setError("");
            setDiseases([]);
            setSearched(true);
            setQuery(searchTerm);

            const response = await fetch(
                `${DISEASE_API}/disease/search?q=${encodeURIComponent(
                    searchTerm.trim()
                )}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Unable to search health information."
                );
            }

            setDiseases(data.results || []);

            if (!data.results?.length) {
                setError("No matching health topics were found.");
            }

        } catch (err) {
            console.error("Disease API error:", err);

            setError(
                err.message ||
                "Unable to connect to MedlinePlus."
            );

        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(event) {
        event.preventDefault();
        searchDisease(query);
    }

    return (
        <AppLayout>

            <PageHeading
                eyebrow="HEALTH LIBRARY"
                title="Health Information"
                subtitle="Explore trusted information about diseases and health conditions."
            />

            <div className="disease-page">

                {/* Search panel */}
                <div className="disease-search-panel">

                    <div className="disease-search-heading">

                        <div>
                            <h3>Explore health conditions</h3>

                            <p>
                                Search for diseases, conditions and health topics.
                            </p>
                        </div>

                        <div className="disease-search-icon">
                            <HeartPulse size={22} />
                        </div>

                    </div>

                    <form
                        className="disease-search-form"
                        onSubmit={handleSubmit}
                    >

                        <Search size={19} />

                        <input
                            type="text"
                            value={query}
                            onChange={(event) =>
                                setQuery(event.target.value)
                            }
                            placeholder="e.g. Diabetes, Cataract, Pneumonia..."
                        />

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? "Searching..." : "Search"}
                        </button>

                    </form>

                    <div className="disease-search-note">
                        <ShieldCheck size={14} />
                        Trusted health information from MedlinePlus
                    </div>

                    {/* Quick searches */}
                    <div className="disease-quick-search">

                        <span>Popular topics</span>

                        <div>
                            {conditions.map((condition) => (
                                <button
                                    type="button"
                                    key={condition}
                                    onClick={() => searchDisease(condition)}
                                    disabled={loading}
                                >
                                    {condition}
                                </button>
                            ))}
                        </div>

                    </div>

                </div>

                {/* Loading */}
                {loading && (
                    <div className="disease-empty-state">
                        <Loader2
                            size={30}
                            className="spin"
                        />

                        <h3>Searching health library</h3>

                        <p>
                            Retrieving information from MedlinePlus.
                        </p>
                    </div>
                )}

                {/* Error */}
                {error && !loading && (
                    <div className="disease-error">
                        <AlertTriangle size={19} />
                        <span>{error}</span>
                    </div>
                )}

                {/* Search results */}
                {!loading && diseases.length > 0 && (
                    <div className="disease-results">

                        <div className="disease-results-heading">

                            <div>
                                <span className="eyebrow">
                                    SEARCH RESULTS
                                </span>

                                <h3>
                                    Results for "{query}"
                                </h3>
                            </div>

                            <span className="disease-count">
                                {diseases.length} topics
                            </span>

                        </div>

                        <div className="disease-results-grid">

                            {diseases.map((disease, index) => (
                                <DiseaseCard
                                    key={`${disease.url}-${index}`}
                                    disease={disease}
                                    index={index}
                                />
                            ))}

                        </div>

                    </div>
                )}

                {/* Initial state */}
                {!loading && !searched && (
                    <div className="disease-empty-state">

                        <div className="disease-empty-icon">
                            <BookOpen size={30} />
                        </div>

                        <h3>Your health information library</h3>

                        <p>
                            Search a health condition or select one of
                            the popular topics above to get started.
                        </p>

                    </div>
                )}

                {/* Disclaimer */}
                <div className="disease-disclaimer">

                    <AlertTriangle size={19} />

                    <div>
                        <strong>Health information notice</strong>

                        <p>
                            Information is provided for general education
                            only. It does not diagnose a condition or replace
                            advice from a qualified healthcare professional.
                        </p>
                    </div>

                </div>

                <div className="disease-source">
                    <ShieldCheck size={15} />
                    Source: MedlinePlus.gov · U.S. National Library of Medicine
                </div>

            </div>

        </AppLayout>
    );
}
