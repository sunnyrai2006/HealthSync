
import React, { useState } from "react";

import {
    Search,
    Pill,
    AlertTriangle,
    Loader2,
    Building2,
    ShieldCheck,
    ChevronDown,
    Info,
    FileText,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";

// In production, set VITE_MEDICINE_API_URL in Vercel.
// Localhost is used only while running the Vite development server.
const MEDICINE_API = (
    import.meta.env.VITE_MEDICINE_API_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:8005" : "")
).replace(/\/+$/, "");

function InfoSection({ title, content }) {
    if (!content) return null;

    return (
        <div className="med-info-section">
            <h4>{title}</h4>
            <p>{content}</p>
        </div>
    );
}

function MedicineCard({ medicine, index }) {
    return (
        <div className="med-card">

            {/* Medicine heading */}
            <div className="med-card-header">

                <div className="med-icon">
                    <Pill size={25} />
                </div>

                <div className="med-title">
                    <span className="med-label">
                        MEDICINE RESULT {index + 1}
                    </span>

                    <h2>
                        {medicine.brand_name ||
                            medicine.generic_name ||
                            "Medicine"}
                    </h2>

                    <p>
                        {medicine.generic_name || "Generic name unavailable"}
                    </p>
                </div>

                <span className="med-status">
                    <ShieldCheck size={14} />
                    FDA label
                </span>

            </div>

            {/* Manufacturer information */}
            <div className="med-meta">

                {medicine.manufacturer && (
                    <div>
                        <Building2 size={16} />
                        <span>{medicine.manufacturer}</span>
                    </div>
                )}

                {medicine.product_type && (
                    <div>
                        <Info size={16} />
                        <span>{medicine.product_type}</span>
                    </div>
                )}

            </div>

            {/* Main information */}
            <div className="med-content-grid">

                {medicine.active_ingredient && (
                    <div className="med-highlight">
                        <span>ACTIVE INGREDIENT</span>
                        <p>{medicine.active_ingredient}</p>
                    </div>
                )}

                {medicine.purpose && (
                    <div className="med-highlight">
                        <span>PURPOSE</span>
                        <p>{medicine.purpose}</p>
                    </div>
                )}

            </div>

            {medicine.indications_and_usage && (
                <div className="med-usage">
                    <h4>Indications and usage</h4>
                    <p>{medicine.indications_and_usage}</p>
                </div>
            )}

            {/* Expandable FDA label information */}
            <details className="med-details">

                <summary>
                    <span>
                        <FileText size={17} />
                        View complete FDA label information
                    </span>

                    <ChevronDown size={18} className="med-chevron" />
                </summary>

                <div className="med-details-content">

                    <InfoSection
                        title="Warnings"
                        content={medicine.warnings}
                    />

                    <InfoSection
                        title="Warnings and precautions"
                        content={medicine.warnings_and_cautions}
                    />

                    <InfoSection
                        title="Adverse reactions"
                        content={medicine.adverse_reactions}
                    />

                    <InfoSection
                        title="Contraindications"
                        content={medicine.contraindications}
                    />

                    <InfoSection
                        title="Dosage and administration (FDA label)"
                        content={medicine.dosage_and_administration}
                    />

                    <InfoSection
                        title="Storage and handling"
                        content={medicine.storage_and_handling}
                    />

                </div>

            </details>

        </div>
    );
}

export default function Medicine() {

    const [query, setQuery] = useState("Paracetamol");
    const [medicines, setMedicines] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searched, setSearched] = useState(false);

    async function handleSearch(event) {
        event.preventDefault();

        if (!query.trim()) {
            setError("Please enter a medicine name.");
            return;
        }

        try {
            if (!MEDICINE_API) {
                throw new Error(
                    "Medicine API URL is not configured. Add VITE_MEDICINE_API_URL in Vercel."
                );
            }

            setLoading(true);
            setError("");
            setSearched(true);
            setMedicines([]);

            const response = await fetch(
                `${MEDICINE_API}/medicine/search?q=${encodeURIComponent(
                    query.trim()
                )}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Unable to search medicine."
                );
            }

            setMedicines(data.results || []);

            if (!data.results?.length) {
                setError("No matching medicine information found.");
            }

        } catch (err) {
            console.error("Medicine API error:", err);

            setError(
                err.message ||
                "Unable to connect to medicine information service."
            );

        } finally {
            setLoading(false);
        }
    }

    return (
        <AppLayout>

            <PageHeading
                eyebrow="HEALTH REFERENCE"
                title="Medicine Information"
                subtitle="Explore medicine details, ingredients and official safety information."
            />

            <div className="med-page">

                {/* Search panel */}
                <div className="med-search-panel">

                    <div className="med-search-heading">
                        <div>
                            <h3>Find a medicine</h3>
                            <p>
                                Search by brand name or generic name.
                            </p>
                        </div>

                        <div className="med-search-icon">
                            <Search size={21} />
                        </div>
                    </div>

                    <form
                        className="med-search-form"
                        onSubmit={handleSearch}
                    >

                        <Search size={19} />

                        <input
                            type="text"
                            value={query}
                            onChange={(event) =>
                                setQuery(event.target.value)
                            }
                            placeholder="e.g. Paracetamol, Ibuprofen, Aspirin"
                        />

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? "Searching..." : "Search"}
                        </button>

                    </form>

                    <div className="med-search-note">
                        <ShieldCheck size={14} />
                        Information retrieved from the FDA database
                    </div>

                </div>

                {/* Loading */}
                {loading && (
                    <div className="med-empty-state">
                        <Loader2 size={30} className="spin" />
                        <h3>Searching medicine database</h3>
                        <p>Please wait while we retrieve FDA information.</p>
                    </div>
                )}

                {/* Error */}
                {error && !loading && (
                    <div className="med-error">
                        <AlertTriangle size={19} />
                        <span>{error}</span>
                    </div>
                )}

                {/* Results */}
                {!loading && medicines.length > 0 && (
                    <div className="med-results">

                        <div className="med-results-heading">
                            <div>
                                <span className="eyebrow">
                                    SEARCH RESULTS
                                </span>

                                <h3>
                                    Medicine information
                                </h3>
                            </div>

                            <span className="med-count">
                                {medicines.length} results
                            </span>
                        </div>

                        {medicines.map((medicine, index) => (
                            <MedicineCard
                                key={`${medicine.brand_name}-${index}`}
                                medicine={medicine}
                                index={index}
                            />
                        ))}

                    </div>
                )}

                {/* Initial state */}
                {!loading && !searched && (
                    <div className="med-empty-state">
                        <div className="med-empty-icon">
                            <Pill size={30} />
                        </div>

                        <h3>Search for medicine information</h3>

                        <p>
                            Enter a medicine name to view its
                            ingredients, purpose and FDA label details.
                        </p>
                    </div>
                )}

                {/* Disclaimer */}
                <div className="med-disclaimer">
                    <AlertTriangle size={19} />

                    <div>
                        <strong>Important medical notice</strong>

                        <p>
                            This information is provided for educational
                            reference only. FDA labels may differ between
                            brands and formulations. Do not use this page
                            to select medicines or determine a dosage.
                            Consult a qualified healthcare professional.
                        </p>
                    </div>
                </div>

                <div className="med-source">
                    <ShieldCheck size={15} />
                    Source: FDA openFDA Drug Label Database
                </div>

            </div>

        </AppLayout>
    );
}
