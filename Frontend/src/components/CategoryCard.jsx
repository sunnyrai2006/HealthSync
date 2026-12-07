
import React from "react";
import { Link } from "react-router-dom";

export default function CategoryCard({
    category,
    onClick,
    selected = false,
    link = false,
}) {
    const {
        name,
        description,
        Icon,
        tint,
    } = category;

    const content = (
        <>
            <span className="category-icon">
                <Icon size={19} />
            </span>

            <b>{name}</b>

            <small>{description}</small>
        </>
    );

    if (link) {
        return (
            <Link
                to="/screening"
                state={{ categoryName: name }}
                className={`category-card ${tint}`}
            >
                {content}
            </Link>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            className={`category-card ${tint} ${
                selected ? "selected" : ""
            }`}
        >
            {content}
        </button>
    );
}
