
import React from "react";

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
            <a
                href="/screening"
                className={`category-card ${tint}`}
            >
                {content}
            </a>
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
