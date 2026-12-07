
import React, { useState } from "react";
import {
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    ArrowRight,
} from "lucide-react";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import CategoryCard from "../components/CategoryCard";
import { categories } from "../data/categories";

export default function Screening() {
    const navigate = useNavigate();
    const location = useLocation();

    const [category, setCategory] = useState(() => {
        return (
            categories.find(
                (item) =>
                    item.name === location.state?.categoryName
            ) || categories[0]
        );
    });

    const isDiabetes =
        category?.name.toLowerCase().includes("diabetes");

    const isMetabolic =
        category?.name.toLowerCase().includes("metabolic");

    const isKidney =
        category?.name.toLowerCase().includes("kidney");

    const isLiver =
        category?.name.toLowerCase().includes("liver");

    const handleNext = () => {
        if (!category) return;

        if (isDiabetes) {
            navigate("/screening/diabetes", {
                state: { categoryName: category.name },
            });
            return;
        }

        if (isMetabolic) {
            navigate("/screening/metabolic", {
                state: { categoryName: category.name },
            });
            return;
        }

        if (isKidney) {
            navigate("/screening/kidney", {
                state: { categoryName: category.name },
            });
            return;
        }

        if (isLiver) {
            navigate("/screening/liver", {
                state: { categoryName: category.name },
            });
            return;
        }

        navigate("/screening/upload", {
            state: { categoryName: category.name },
        });
    };

    return (
        <AppLayout>
            <PageHeading
                eyebrow="AI-POWERED TOOLS"
                title="Health Screening"
                subtitle="Select a category to begin your AI-powered health screening."
            />

            <div className="panel screening-panel">
                <h3>Choose screening category</h3>

                <div className="category-grid compact">
                    {categories.map((item) => (
                        <CategoryCard
                            key={item.name}
                            category={item}
                            selected={category?.name === item.name}
                            onClick={() => setCategory(item)}
                        />
                    ))}
                </div>

                <div className="form-actions">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleNext}
                        disabled={!category}
                    >
                        Next
                        <ArrowRight size={15} />
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
