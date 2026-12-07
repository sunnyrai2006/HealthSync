
import React, { useState } from "react";

import {
    Search,
    Loader2,
    Apple,
    Flame,
    Beef,
    Wheat,
    Droplets,
    AlertTriangle,
    ShieldCheck,
    Utensils,
    Clock,
    Users,
} from "lucide-react";

import {
    collection,
    doc,
    writeBatch,
    serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";

import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";

// ==========================================
// API CONFIGURATION
// ==========================================

// Set both URLs in Vercel for Production and Preview.
// Localhost fallbacks are used only during local Vite development.
const NUTRITION_API = (
    import.meta.env.VITE_NUTRITION_API_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:8007" : "")
).replace(/\/+$/, "");

const MEAL_PLAN_API = (
    import.meta.env.VITE_MEAL_PLAN_API_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:8008" : "")
).replace(/\/+$/, "");

// ==========================================
// DAILY MEAL SCHEDULE
// ==========================================

const DAILY_MEALS = [
    { name: "Breakfast", time: "8:00 AM" },
    { name: "Lunch", time: "1:00 PM" },
    { name: "Dinner", time: "8:00 PM" },
];

// ==========================================
// NUTRIENT CONFIGURATION
// ==========================================

const nutrientCards = [
    {
        key: "calories",
        label: "Calories",
        unit: "kcal",
        icon: Flame,
    },
    {
        key: "protein",
        label: "Protein",
        unit: "g",
        icon: Beef,
    },
    {
        key: "carbohydrates",
        label: "Carbohydrates",
        unit: "g",
        icon: Wheat,
    },
    {
        key: "fat",
        label: "Total fat",
        unit: "g",
        icon: Droplets,
    },
    {
        key: "fiber",
        label: "Dietary fiber",
        unit: "g",
        icon: Apple,
    },
];

// ==========================================
// USDA FOOD CARD
// ==========================================

function FoodCard({ food }) {
    return (
        <div className="nutrition-food-card">
            <div className="nutrition-food-header">
                <div className="nutrition-food-icon">
                    <Apple size={22} />
                </div>

                <div>
                    <h3>{food.description}</h3>

                    <span className="nutrition-food-type">
                        {food.data_type}
                    </span>
                </div>
            </div>

            {food.brand_owner && (
                <p className="nutrition-brand">
                    Brand: {food.brand_owner}
                </p>
            )}

            <div className="nutrition-food-grid">
                {nutrientCards.map(
                    ({ key, label, unit, icon: Icon }) => {
                        const nutrient = food.nutrients?.[key];

                        return (
                            <div
                                className="nutrition-food-stat"
                                key={key}
                            >
                                <Icon size={17} />

                                <span>{label}</span>

                                <strong>
                                    {nutrient?.value != null
                                        ? `${nutrient.value} ${nutrient.unit || unit}`
                                        : "N/A"}
                                </strong>
                            </div>
                        );
                    }
                )}
            </div>

            {food.serving_size && (
                <p className="nutrition-serving">
                    Listed serving size: {food.serving_size}{" "}
                    {food.serving_size_unit}
                </p>
            )}

            {food.ingredients && (
                <details className="nutrition-details">
                    <summary>View ingredients</summary>
                    <p>{food.ingredients}</p>
                </details>
            )}
        </div>
    );
}

// ==========================================
// DAILY NUTRITION SUMMARY
// ==========================================

function NutritionSummary({ nutrients }) {
    if (!nutrients) return null;

    const items = [
        {
            label: "Calories",
            value: nutrients.calories,
            unit: "kcal",
            icon: Flame,
        },
        {
            label: "Protein",
            value: nutrients.protein,
            unit: "g",
            icon: Beef,
        },
        {
            label: "Carbohydrates",
            value: nutrients.carbohydrates,
            unit: "g",
            icon: Wheat,
        },
        {
            label: "Fat",
            value: nutrients.fat,
            unit: "g",
            icon: Droplets,
        },
    ];

    return (
        <div className="nutrition-summary">
            <span className="eyebrow">
                DAILY NUTRITION SUMMARY
            </span>

            <h3>Your daily nutritional intake</h3>

            <div className="nutrition-food-grid">
                {items.map(({ label, value, unit, icon: Icon }) => (
                    <div
                        className="nutrition-food-stat"
                        key={label}
                    >
                        <Icon size={19} />

                        <span>{label}</span>

                        <strong>
                            {value != null
                                ? `${value} ${unit}`
                                : "N/A"}
                        </strong>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ==========================================
// MAIN MEAL PLAN PAGE
// ==========================================

export default function MealPlan() {

    // --------------------------------------
    // USDA FOOD SEARCH STATES
    // --------------------------------------

    const [query, setQuery] = useState("");
    const [foods, setFoods] = useState([]);

    const [foodLoading, setFoodLoading] = useState(false);
    const [foodError, setFoodError] = useState("");
    const [searched, setSearched] = useState(false);

    // --------------------------------------
    // MEAL PLAN FORM STATES
    // --------------------------------------

    const [dietPreference, setDietPreference] =
        useState("Vegetarian");

    const [healthGoal, setHealthGoal] =
        useState("Balanced nutrition");

    const [calories, setCalories] = useState(1800);

    const [allergies, setAllergies] = useState("");

    // --------------------------------------
    // GENERATED MEAL PLAN STATES
    // --------------------------------------

    const [mealPlan, setMealPlan] = useState(null);
    const [mealLoading, setMealLoading] = useState(false);
    const [mealError, setMealError] = useState("");
    const [saveMessage, setSaveMessage] = useState("");

    // ==========================================
    // USDA FOOD SEARCH
    // ==========================================

    async function searchFood(searchTerm) {
        if (!searchTerm.trim()) {
            setFoodError("Please enter a food name.");
            return;
        }

        try {
            if (!NUTRITION_API) {
                throw new Error(
                    "Nutrition API URL is not configured. Add VITE_NUTRITION_API_URL in Vercel."
                );
            }

            setFoodLoading(true);
            setFoodError("");
            setFoods([]);
            setSearched(true);
            setQuery(searchTerm);

            const response = await fetch(
                `${NUTRITION_API}/nutrition/search?q=${encodeURIComponent(
                    searchTerm.trim()
                )}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    "Unable to retrieve nutrition information."
                );
            }

            setFoods(data.results || []);

            if (!data.results?.length) {
                setFoodError(
                    "No matching food information was found."
                );
            }
        } catch (err) {
            console.error("USDA Nutrition API error:", err);

            setFoodError(
                err.message ||
                "Unable to connect to USDA FoodData Central."
            );
        } finally {
            setFoodLoading(false);
        }
    }

    function handleSearch(event) {
        event.preventDefault();
        searchFood(query);
    }

    // ==========================================
    // SAVE MEAL PLAN TO FIRESTORE
    // ==========================================

    async function saveMealPlanToFirestore(data, allergyList) {
        const user = auth.currentUser;

        if (!user?.uid) {
            throw new Error(
                "You must be logged in to save your meal plan."
            );
        }

        const userId = user.uid;

        const mealPlanRef = doc(
            collection(db, "users", userId, "mealPlans")
        );

        const activityRef = doc(
            collection(db, "users", userId, "activities")
        );

        const batch = writeBatch(db);

        batch.set(mealPlanRef, {
            dietPreference,
            healthGoal,
            calories: Number(calories),
            allergies: allergyList,
            requestedDays: 1,
            meals: data.meal_plan.meals,
            nutrients: data.meal_plan.nutrients || {},
            source: "Spoonacular",
            createdAt: serverTimestamp(),
        });

        batch.set(activityRef, {
            type: "meal_plan",
            title: "Daily meal plan created",
            description: `${dietPreference} meal plan · ${calories} kcal target`,
            mealPlanId: mealPlanRef.id,
            createdAt: serverTimestamp(),
        });

        await batch.commit();

        return mealPlanRef.id;
    }

    // ==========================================
    // SPOONACULAR MEAL PLAN GENERATION
    // ==========================================

    async function generateMealPlan(event) {
        event.preventDefault();

        if (
            Number(calories) < 1000 ||
            Number(calories) > 4000
        ) {
            setMealError(
                "Please enter calories between 1000 and 4000."
            );
            return;
        }

        if (!auth.currentUser?.uid) {
            setMealError("Please log in before generating a meal plan.");
            return;
        }

        try {
            if (!MEAL_PLAN_API) {
                throw new Error(
                    "Meal Plan API URL is not configured. Add VITE_MEAL_PLAN_API_URL in Vercel."
                );
            }

            setMealLoading(true);
            setMealError("");
            setSaveMessage("");
            setMealPlan(null);

            const allergyList = allergies
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean);

            const response = await fetch(
                `${MEAL_PLAN_API}/meal-plan/generate`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        user_id: auth.currentUser.uid,
                        diet_preference: dietPreference,
                        health_goal: healthGoal,
                        calories: Number(calories),
                        allergies: allergyList,
                        days: 1,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    "Unable to generate your meal plan."
                );
            }

            if (!data.meal_plan?.meals?.length) {
                throw new Error(
                    "No meals were returned. Please try again."
                );
            }

            // Display the generated plan first.
            setMealPlan(data);

            // Save the plan and activity in Firestore.
            try {
                await saveMealPlanToFirestore(data, allergyList);

                setSaveMessage(
                    "Your meal plan has been saved successfully."
                );

                console.log("Meal plan saved to Firestore.");
            } catch (saveError) {
                console.error(
                    "Meal plan Firestore saving error:",
                    saveError
                );

                setSaveMessage(
                    "Your meal plan was generated, but could not be saved to your history."
                );
            }
        } catch (err) {
            console.error("Spoonacular Meal Planner error:", err);

            setMealError(
                err.message ||
                "Unable to connect to the Meal Planner API."
            );
        } finally {
            setMealLoading(false);
        }
    }

    // ==========================================
    // PREPARE MEAL TABLE DATA
    // ==========================================

    const generatedMeals = mealPlan?.meal_plan?.meals || [];

    const dailyNutrients = mealPlan?.meal_plan?.nutrients;

    // ==========================================
    // PAGE UI
    // ==========================================

    return (
        <AppLayout>
            <PageHeading
                eyebrow="PERSONALIZED NUTRITION"
                title="Your Daily Meal Plan"
                subtitle="Explore food nutrition and plan your breakfast, lunch and dinner."
            />

            {/* TOP BANNER */}

            <div className="nutrition-banner">
                <div>
                    <span className="eyebrow">
                        DAILY NUTRITION PLANNER
                    </span>

                    <h2>Eat better, live healthier</h2>

                    <p>
                        Explore food nutrition and create a daily
                        meal schedule based on your preferences.
                    </p>
                </div>

                <div className="nutrition-stats">
                    <b>
                        USDA
                        <small>Food Data</small>
                    </b>

                    <b>
                        3
                        <small>Daily meals</small>
                    </b>
                </div>
            </div>

            {/* USDA FOOD NUTRITION SEARCH */}

            <div className="panel nutrition-search-panel">
                <div className="nutrition-section-heading">
                    <div>
                        <span className="eyebrow">
                            USDA FOODDATA CENTRAL
                        </span>

                        <h3>Food Nutrition Search</h3>

                        <p>
                            Search any food to check its nutritional
                            values.
                        </p>
                    </div>

                    <div className="nutrition-search-icon">
                        <Apple size={23} />
                    </div>
                </div>

                <form
                    className="nutrition-search-form"
                    onSubmit={handleSearch}
                >
                    <Search size={18} />

                    <input
                        type="text"
                        value={query}
                        onChange={(event) =>
                            setQuery(event.target.value)
                        }
                        placeholder="Search food (e.g. rice, banana, oats)"
                    />

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={foodLoading}
                    >
                        {foodLoading ? "Searching..." : "Search"}
                    </button>
                </form>

                <div className="nutrition-quick-search">
                    <span>Popular foods</span>

                    <div>
                        {[
                            "Banana",
                            "Rice",
                            "Oats",
                            "Milk",
                            "Egg",
                            "Apple",
                        ].map((food) => (
                            <button
                                type="button"
                                key={food}
                                disabled={foodLoading}
                                onClick={() => searchFood(food)}
                            >
                                {food}
                            </button>
                        ))}
                    </div>
                </div>

                {foodLoading && (
                    <div className="nutrition-empty-state">
                        <Loader2
                            size={27}
                            className="spin"
                        />

                        <h3>Searching food database</h3>

                        <p>
                            Retrieving nutrition information from USDA.
                        </p>
                    </div>
                )}

                {foodError && !foodLoading && (
                    <div className="notice warning">
                        <AlertTriangle size={17} />
                        {foodError}
                    </div>
                )}

                {foods.length > 0 && !foodLoading && (
                    <div className="nutrition-results">
                        <div className="nutrition-results-heading">
                            <div>
                                <span className="eyebrow">
                                    SEARCH RESULTS
                                </span>

                                <h3>Results for "{query}"</h3>
                            </div>

                            <span className="nutrition-result-count">
                                {foods.length} foods
                            </span>
                        </div>

                        {foods.map((food) => (
                            <FoodCard
                                key={food.fdc_id}
                                food={food}
                            />
                        ))}
                    </div>
                )}

                {!searched && !foodLoading && (
                    <div className="nutrition-empty-state">
                        <div className="nutrition-empty-icon">
                            <Apple size={27} />
                        </div>

                        <h3>Explore food nutrition</h3>

                        <p>
                            Search for a food or select one of the
                            popular foods above.
                        </p>
                    </div>
                )}

                <div className="nutrition-data-source">
                    <ShieldCheck size={15} />
                    Data source: USDA FoodData Central
                </div>
            </div>

            {/* DAILY MEAL PLAN FORM */}

            <div className="panel meal-plan-form-panel">
                <div className="nutrition-section-heading">
                    <div>
                        <span className="eyebrow">
                            YOUR PREFERENCES
                        </span>

                        <h3>Create your daily meal plan</h3>

                        <p>
                            Set your food preferences and daily
                            calorie target.
                        </p>
                    </div>

                    <div className="nutrition-search-icon">
                        <Utensils size={23} />
                    </div>
                </div>

                <form
                    className="form-grid"
                    onSubmit={generateMealPlan}
                >
                    <label>
                        Diet preference

                        <select
                            value={dietPreference}
                            onChange={(event) =>
                                setDietPreference(event.target.value)
                            }
                        >
                            <option value="Vegetarian">
                                Vegetarian
                            </option>

                            <option value="Non-vegetarian">
                                Non-vegetarian
                            </option>

                            <option value="Vegan">
                                Vegan
                            </option>

                            <option value="Pescetarian">
                                Pescetarian
                            </option>

                            <option value="Paleo">
                                Paleo
                            </option>
                        </select>
                    </label>

                    <label>
                        Daily calorie target (kcal)

                        <input
                            type="number"
                            min="1000"
                            max="4000"
                            value={calories}
                            onChange={(event) =>
                                setCalories(event.target.value)
                            }
                            required
                        />
                    </label>

                    <label>
                        Health goal

                        <select
                            value={healthGoal}
                            onChange={(event) =>
                                setHealthGoal(event.target.value)
                            }
                        >
                            <option>Balanced nutrition</option>
                            <option>Weight management</option>
                            <option>Muscle gain</option>
                        </select>
                    </label>

                    <label>
                        Plan duration

                        <input
                            type="text"
                            value="1 day"
                            disabled
                        />
                    </label>

                    <label className="span-2">
                        Food allergies or restrictions

                        <input
                            type="text"
                            value={allergies}
                            onChange={(event) =>
                                setAllergies(event.target.value)
                            }
                            placeholder="Example: peanuts, dairy, soy"
                        />
                    </label>

                    {mealError && (
                        <div className="notice warning span-2">
                            <AlertTriangle size={17} />
                            {mealError}
                        </div>
                    )}

                    <button
                        className="btn btn-primary"
                        type="submit"
                        disabled={mealLoading}
                    >
                        {mealLoading ? (
                            <>
                                <Loader2
                                    size={17}
                                    className="spin"
                                />
                                Generating meal plan...
                            </>
                        ) : (
                            <>
                                <Utensils size={17} />
                                Generate daily meal plan
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* GENERATED DAILY MEAL PLAN */}

            {mealPlan && (
                <div className="panel generated-meal-plan">
                    <div className="nutrition-results-heading">
                        <div>
                            <span className="eyebrow">
                                YOUR PERSONALIZED SCHEDULE
                            </span>

                            <h3>Your daily meal plan</h3>

                            <p>
                                {mealPlan.diet_preference}
                                {" · "}
                                {mealPlan.requested_calories} kcal target
                            </p>
                        </div>

                        <span className="nutrition-result-count">
                            1 Day
                        </span>
                    </div>

                    <div className="daily-meal-table-wrapper">
                        <table className="daily-meal-table">
                            <thead>
                                <tr>
                                    <th>Meal</th>
                                    <th>Suggested time</th>
                                    <th>What to eat</th>
                                    <th>Preparation time</th>
                                    <th>Servings</th>
                                </tr>
                            </thead>

                            <tbody>
                                {generatedMeals.map((meal, index) => {
                                    const schedule =
                                        DAILY_MEALS[index] || {
                                            name: `Meal ${index + 1}`,
                                            time: "As preferred",
                                        };

                                    return (
                                        <tr key={meal.id}>
                                            <td>
                                                <strong>
                                                    {schedule.name}
                                                </strong>
                                            </td>

                                            <td>{schedule.time}</td>

                                            <td>
                                                <div className="daily-meal-food">
                                                    <span>
                                                        {meal.title}
                                                    </span>

                                                    {meal.sourceUrl && (
                                                        <a
                                                            href={meal.sourceUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="daily-meal-recipe-link"
                                                        >
                                                            View recipe
                                                        </a>
                                                    )}
                                                </div>
                                            </td>

                                            <td>
                                                <span className="meal-table-meta">
                                                    <Clock size={15} />
                                                    {meal.readyInMinutes} min
                                                </span>
                                            </td>

                                            <td>
                                                <span className="meal-table-meta">
                                                    <Users size={15} />
                                                    {meal.servings}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <NutritionSummary nutrients={dailyNutrients} />

                    {saveMessage && (
                        <div className="nutrition-data-source">
                            <ShieldCheck size={15} />
                            {saveMessage}
                        </div>
                    )}

                    <div className="nutrition-data-source">
                        <ShieldCheck size={15} />
                        Recipe and nutrition data: Spoonacular
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                            setMealPlan(null);
                            setMealError("");
                            setSaveMessage("");
                        }}
                    >
                        Generate another plan
                    </button>
                </div>
            )}

            {/* LOADING STATE */}

            {mealLoading && (
                <div className="panel nutrition-empty-state">
                    <Loader2
                        size={30}
                        className="spin"
                    />

                    <h3>Preparing your daily meal plan</h3>

                    <p>
                        Fetching meals and nutritional information.
                    </p>
                </div>
            )}

            {/* EMPTY STATE */}

            {!mealPlan && !mealLoading && (
                <div className="panel nutrition-empty-state">
                    <div className="nutrition-empty-icon">
                        <Utensils size={27} />
                    </div>

                    <h3>Your daily meal plan starts here</h3>

                    <p>
                        Set your preferences above and generate
                        your breakfast, lunch and dinner schedule.
                    </p>
                </div>
            )}

            {/* MEDICAL DISCLAIMER */}

            <div className="nutrition-medical-note">
                <AlertTriangle size={17} />

                <p>
                    Nutrition values are reference estimates and may
                    vary by food variety, preparation and serving size.
                    Generated meal suggestions are not an individualized
                    medical diet prescription. Always verify ingredients
                    and allergens before consuming a recipe.
                </p>
            </div>
        </AppLayout>
    );
}
