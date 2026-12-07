
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";
import DiabetesForm from "../components/DiabetesForm";

export default function DiabetesScreening() {
    const location = useLocation();
    const navigate = useNavigate();

    const categoryName =
        location.state?.categoryName || "Diabetes";

    return (
        <AppLayout>
            <PageHeading
                eyebrow="STEP 2 OF 3"
                title="Diabetes Health Assessment"
                subtitle="Complete the health questionnaire to estimate diabetes screening risk."
            />

            <DiabetesForm
                categoryName={categoryName}
            />
        </AppLayout>
    );
}
