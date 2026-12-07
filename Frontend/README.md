# HealthAI React Frontend (Modular)

This project separates the UI into reusable React components and page files.

## Run in VS Code
Open the folder containing `package.json` in VS Code terminal, then run:

```bash
npm install
npm run dev
```

Open the localhost URL shown by Vite (usually http://localhost:5173).

## Folder structure

```text
src/
  components/
    Brand.jsx
    Sidebar.jsx
    Topbar.jsx
    PageHeading.jsx
    StatCard.jsx
    ActivityRow.jsx
    CategoryCard.jsx
  data/
    categories.js
  layouts/
    AppLayout.jsx
  pages/
    Landing.jsx
    Auth.jsx
    Dashboard.jsx
    Screening.jsx
    History.jsx
    MealPlan.jsx
    Profile.jsx
    Medicine.jsx
    Disease.jsx
    Result.jsx
  App.jsx
  main.jsx
  styles.css
```

## Notes
- React UI files use `.jsx` / `.js`, not `.py`.
- This is a frontend prototype. Connect Firebase, backend APIs and trained AI models before using it with real users.
- Authentication form, screening inference, medicine lookup, meal-plan generation, and report download are placeholders.
- The sample result is not a medical diagnosis.
