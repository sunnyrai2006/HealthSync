# HealthSync – AI-Based Multi-Disease Screening System

**HealthSync** is an AI-powered multi-disease screening platform developed using Machine Learning, Deep Learning, and Computer Vision. It integrates multiple prediction models with a web-based application to support preliminary screening across different health categories.

The project combines a React frontend, Python FastAPI backend services, trained ML/DL models, and Firebase.

## Features

- Multi-disease screening using AI and machine learning.
- Medical image analysis using deep learning and computer vision.
- Structured health-data prediction using machine learning.
- Firebase Authentication and Cloud Firestore integration.
- User health profiles and screening history.
- Disease and medicine information search.
- Food nutrition search and meal-plan generation.
- Modular frontend and backend architecture.

## Screening Categories

| Category | Model / Technology |
|---|---|
| Eye | EfficientNetB0 |
| Skin | EfficientNetB0 |
| Respiratory | ResNet50 |
| Bone & Joint | DenseNet121 |
| Dental | YOLO object detection |
| Kidney | Support Vector Machine |
| Liver | Machine Learning pipeline |
| Diabetes | XGBoost |
| Metabolic | XGBoost |

**Note:** The Metabolic category has a backend prediction implementation, while its frontend availability is currently marked as coming soon.

## Technology Stack

**Frontend**
- React.js
- Vite
- JavaScript
- React Router DOM
- CSS
- Lucide React

**Backend**
- Python
- FastAPI
- Uvicorn
- REST APIs

**AI / Machine Learning**
- TensorFlow and Keras
- Scikit-learn
- XGBoost
- Ultralytics YOLO
- NumPy and Pandas
- Pillow

**Database and Authentication**
- Firebase Authentication
- Cloud Firestore

**External Services**
- USDA FoodData Central – Nutrition information
- Spoonacular – Meal planning
- MedlinePlus – Disease information
- openFDA – Medicine information

## Project Structure

```text
HealthSync/
│
├── Backend/
│   ├── Bone_Xray_Model/
│   ├── dental_model/
│   ├── diabetic_model/
│   ├── eye_model/
│   ├── kidney_model/
│   ├── liver_model/
│   ├── metabolic_model/
│   ├── res_model/
│   ├── skin_model/
│   │
│   ├── bone_joint_api.py
│   ├── dental_api.py
│   ├── diabetes_api.py
│   ├── disease_api.py
│   ├── eye_api.py
│   ├── kidney_api.py
│   ├── liver_api.py
│   ├── meal_plan_api.py
│   ├── medicine_api.py
│   ├── metabolic_api.py
│   ├── nutrition_api.py
│   ├── respiratory_api.py
│   ├── skin_api.py
│   └── requirements.txt
│
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── data/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── firebase.js
│   │   └── styles.css
│   │
│   ├── package.json
│   └── index.html
│
└── README.md
```

## Backend Services

| Service | Port |
|---|---:|
| Bone & Joint | 8000 |
| Eye | 8001 |
| Respiratory | 8002 |
| Diabetes | 8003 |
| Dental | 8004 |
| Nutrition | 8007 |
| Meal Planner | 8008 |
| Kidney | 8009 |
| Skin | 8010 |
| Liver | 8011 |
| Metabolic | 8012 |

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sunnyrai2006/HealthSync.git
cd HealthSync
```

### 2. Frontend Setup

```bash
cd Frontend
npm install
```

Create a `.env` file in the Frontend directory and configure your Firebase environment variables:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Start the frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open a separate terminal:

```bash
cd Backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables and model paths. Start the individual backend services using their corresponding application entry points and configured ports.

## Security

- Environment files and API credentials are excluded from the repository.
- Do not commit Firebase service-account credentials or private API keys.
- Configure Firebase security rules before deployment.
- Keep third-party API credentials private.

## Project Status

HealthSync is an academic and research project. Its frontend, backend services, machine learning models, and Firebase integration are developed as modular components.

Feature availability may vary across screening categories.

## Future Enhancements

- Improve prediction performance and model generalization.
- Expand screening capabilities.
- Enhance result visualization and reporting.
- Improve deployment, scalability, and security.
- Conduct additional model validation and testing.

## Contributors

- **Sunny Rai**
- **Prem Kumar**
- **Himanshu**

## Disclaimer

HealthSync is developed for academic, educational, and preliminary research screening purposes. It is not a medical diagnostic system and must not replace professional medical advice, clinical evaluation, or treatment.

---

**HealthSync – Bringing AI and Healthcare Screening Together.**
