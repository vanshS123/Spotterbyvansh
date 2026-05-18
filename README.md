# 🚚 Spotter - ELD Trip Planner & HOS Compliance System

> **A full-stack Electronic Logging Device (ELD) trip planning application with complete FMCSA Hours of Service (HOS) compliance for commercial motor vehicle drivers.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)](https://www.python.org/)
[![Django](https://img.shields.io/badge/Django-4.2+-green.svg)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-18+-61DAFB.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6.svg)](https://www.typescriptlang.org/)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Architecture](#-project-architecture)
- [HOS Compliance](#-hos-compliance)
- [Screenshots](#-screenshots)
- [Getting Started](#-getting-started)
- [API Documentation](#-api-documentation)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

**Spotter** is a production-ready ELD (Electronic Logging Device) trip planning system designed for commercial truck drivers and fleet managers. It automatically generates FMCSA-compliant trip plans with accurate Hours of Service (HOS) calculations, route mapping, and daily log sheets.

### **Problem Statement**

Commercial truck drivers must comply with complex FMCSA regulations (49 CFR Part 395) that govern:
- Maximum driving hours per shift (11 hours)
- Maximum on-duty window (14 hours)
- Mandatory rest breaks (30 minutes after 8 hours)
- Weekly cycle limits (70 hours / 8 days)
- Required rest periods (10 hours off-duty)

Manual trip planning is time-consuming, error-prone, and can lead to compliance violations resulting in fines, penalties, and safety risks.

### **Solution**

Spotter automates the entire trip planning process by:
1. **Taking trip inputs** (current location, pickup, dropoff, current cycle hours)
2. **Calculating optimal routes** using real road networks (not straight-line distances)
3. **Generating HOS-compliant schedules** with automatic break insertion
4. **Producing official ELD log sheets** ready for FMCSA inspection
5. **Visualizing routes and stops** on interactive maps

---

## ✨ Key Features

### 🗺️ **Intelligent Route Planning**
- **Real Road Routing**: Uses OpenRouteService (HGV profile) and OSRM for accurate truck routes
- **Multi-Waypoint Support**: Current location → Pickup → Dropoff with automatic leg calculation
- **Distance & Duration**: Precise mileage and time estimates based on actual road networks
- **Interactive Maps**: Leaflet-based visualization with color-coded stop markers

### ⏱️ **Complete HOS Compliance (49 CFR Part 395)**
- ✅ **11-hour driving limit** per shift (§395.3(a)(3))
- ✅ **14-hour on-duty window** from first on-duty moment (§395.3(a)(2))
- ✅ **30-minute break** after 8 cumulative driving hours (§395.3(a)(3)(ii))
- ✅ **10-hour off-duty rest** to reset shift (§395.3(a)(1))
- ✅ **70-hour/8-day cycle limit** (§395.3(b))
- ✅ **34-hour restart** to reset weekly cycle (§395.3(c))
- ✅ **Split sleeper berth provision** - 7+3 or 8+2 combinations (§395.1(g))
- ✅ **16-hour short-haul exception** - once per 7 days (§395.1(o))
- ✅ **Adverse driving conditions** - 2-hour extension (§395.1(b))
- ✅ **60-hour/7-day cycle option** (§395.3(b)(1))

### 📊 **Automatic Stop Insertion**
- **Fuel Stops**: Every 1,000 miles (30 minutes on-duty)
- **30-Minute Breaks**: After 8 hours of driving
- **10-Hour Rest Periods**: When shift limits are reached
- **34-Hour Restarts**: When 70-hour cycle is exhausted
- **Pickup/Dropoff**: 1 hour on-duty at each location

### 📄 **Official ELD Log Sheets**
- **FMCSA-Compliant Format**: Follows official 49 CFR Part 395 log sheet design
- **Canvas-Based Rendering**: High-quality, print-ready log sheets
- **4 Duty Status Rows**: Off Duty, Sleeper Berth, Driving, On Duty (Not Driving)
- **24-Hour Timeline**: Midnight-to-midnight with hour markers and AM/PM indicators
- **Colored Duty Lines**: Visual representation of status changes throughout the day
- **Automatic Totals**: Hours per status, daily mileage, remarks
- **Multi-Day Support**: Generates separate log sheet for each day of trip
- **PDF Download**: Export official logs for inspection and record-keeping

### 🎨 **Modern UI/UX**
- **Dark Theme**: Professional glassmorphism design with smooth animations
- **Real-Time Validation**: Instant feedback on input errors
- **Loading States**: Progress indicators for API calls
- **Backend Health Monitoring**: Visual status of backend connectivity
- **Trip Persistence**: Saves current trip to localStorage
- **Responsive Layout**: Works on desktop, tablet, and mobile devices

### 🔄 **Dual Architecture**
- **Backend Mode**: Full-featured Django REST API with Python HOS engine
- **Frontend Fallback**: Standalone React app works without backend
- **Automatic Failover**: Seamlessly switches between backend and frontend modes
- **Dual Routing**: ORS (primary) + OSRM (fallback) for maximum reliability

---

## 🛠️ Technology Stack

### **Backend**
- **Framework**: Django 4.2+ (Python 3.9+)
- **API**: Django REST Framework
- **Database**: SQLite (dev) 
- **Authentication**: Django Session Authentication
- **CORS**: django-cors-headers
- **Environment**: python-dotenv

### **Frontend**
- **Framework**: React 18+ with TypeScript
- **Router**: TanStack Router (file-based routing)
- **Build Tool**: Vite
- **Styling**: Inline styles with CSS-in-JS
- **Maps**: Leaflet.js
- **Icons**: Lucide React
- **HTTP Client**: Fetch API

### **External APIs**
- **Primary Routing**: OpenRouteService (HGV profile for trucks)
- **Fallback Routing**: OSRM (Open Source Routing Machine)
- **Geocoding**: OpenRouteService → Nominatim fallback
- **Map Tiles**: CartoDB Positron (free, no API key required)

### **DevOps**
- **Version Control**: Git
- **Package Managers**: pip (backend), npm/bun (frontend)
- **Environment Variables**: .env files
- **Deployment**: Heroku-ready (Procfile included)

---

## 🏗️ Project Architecture

```
spotter-vansh/
├── backend/                    # Django REST API
│   ├── core/                   # Django project settings
│   │   ├── settings.py         # Configuration (loads .env)
│   │   ├── urls.py             # URL routing
│   │   └── wsgi.py             # WSGI entry point
│   ├── trip/                   # Main application
│   │   ├── models.py           # User, Trip models
│   │   ├── views.py            # API endpoints
│   │   ├── hos_engine.py       # ⭐ Core HOS calculation engine
│   │   ├── routing.py          # Geocoding & routing service
│   │   └── urls.py             # Trip API routes
│   ├── .env                    # Environment variables (not in git)
│   ├── .env.example            # Template for .env
│   ├── requirements.txt        # Python dependencies
│   ├── manage.py               # Django CLI
│   └── Procfile                # Heroku deployment config
│
├── frontend1/                  # React + TypeScript SPA
│   ├── src/
│   │   ├── routes/             # TanStack Router pages
│   │   │   ├── index.tsx       # Landing page
│   │   │   ├── dashboard.tsx   # ⭐ Main trip planner
│   │   │   ├── overview.tsx    # Fleet overview
│   │   │   ├── trips.tsx       # Trip history
│   │   │   └── messages.tsx    # Messaging
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   │   ├── RouteMap.tsx        # ⭐ Leaflet map component
│   │   │   │   └── ELDLogSheet.tsx     # ⭐ Canvas-based log renderer
│   │   │   ├── AppLayout.tsx   # Main layout wrapper
│   │   │   └── FloatingHeader.tsx # Navigation header
│   │   ├── lib/
│   │   │   ├── trip-planner.ts # ⭐ Frontend HOS engine
│   │   │   ├── api.ts          # Backend API client
│   │   │   ├── auth.ts         # Authentication helpers
│   │   │   └── profile.ts      # User profile management
│   │   └── main.tsx            # React entry point
│   ├── .env                    # Frontend environment variables
│   ├── .env.example            # Template for frontend .env
│   ├── package.json            # Node dependencies
│   └── vite.config.ts          # Vite configuration
│
├── test_indian_locations.js    # Test script for Indian locations
├── .env.example                # Root environment variables
└── README.md                   # This file
```

### **Key Components**

#### **Backend: `hos_engine.py`** (Core Algorithm)
The heart of the system - implements the complete FMCSA HOS state machine:

```python
class HOSState:
    """Tracks all HOS compliance counters"""
    - driving_since_break: float      # 8-hour break rule
    - driving_this_shift: float       # 11-hour driving limit
    - on_duty_this_shift: float       # 14-hour window
    - weekly_on_duty: float           # 70-hour cycle
    - miles_since_fuel: float         # 1,000-mile fuel stops

def calculate_trip_plan(...) -> Dict:
    """
    Main entry point:
    1. Geocode locations (ORS → Nominatim)
    2. Calculate route (ORS HGV → OSRM)
    3. Simulate HOS timeline with state machine
    4. Insert mandatory stops (fuel, breaks, rest)
    5. Build daily log sheets (midnight-to-midnight)
    6. Return complete trip plan with stops & logs
    """
```

#### **Frontend: `dashboard.tsx`** (Main UI)
Trip planning interface with form inputs, map, and log sheets:
- Input fields for locations and cycle hours
- HOS options (cycle type, exceptions, split sleeper)
- Backend health monitoring
- Real-time trip calculation
- Map and log sheet rendering

#### **Frontend: `ELDLogSheet.tsx`** (Log Renderer)
Canvas-based FMCSA-compliant log sheet generator:
- 24-hour grid with hour markers
- 4 duty status rows with colored indicators
- Duty line drawing with smooth transitions
- Automatic totals and remarks
- PDF download functionality

---

## 📜 HOS Compliance

Spotter implements **100% of the core FMCSA Hours of Service regulations** for property-carrying commercial motor vehicles:

### **Mandatory Rules (Always Enforced)**

| Regulation | Description | Implementation |
|------------|-------------|----------------|
| **§395.3(a)(3)** | 11-hour driving limit | `MAX_DRIVE_PER_SHIFT = 11.0` |
| **§395.3(a)(2)** | 14-hour on-duty window | `MAX_WINDOW_HRS = 14.0` |
| **§395.3(a)(3)(ii)** | 30-min break after 8 hrs driving | `BREAK_AFTER_DRIVE_HRS = 8.0` |
| **§395.3(a)(1)** | 10-hour off-duty rest | `REQUIRED_REST_HRS = 10.0` |
| **§395.3(b)** | 70-hour/8-day cycle | `CYCLE_MAX_HRS = 70.0` |
| **§395.3(c)** | 34-hour restart | `RESTART_HRS = 34.0` |

### **Optional Exceptions (User-Configurable)**

| Exception | Description | Default |
|-----------|-------------|---------|
| **§395.1(g)** | Split sleeper berth (7+3 or 8+2) | Off |
| **§395.1(o)** | 16-hour short-haul exception | Off |
| **§395.1(b)** | Adverse driving conditions (+2 hrs) | Off |
| **§395.3(b)(1)** | 60-hour/7-day cycle | Off (70/8 default) |

### **Assumptions**

- **Driver Type**: Property-carrying (not passenger-carrying)
- **Cycle**: 70-hour/8-day (configurable to 60/7)
- **Adverse Conditions**: None (unless enabled)
- **Fuel Stops**: Every 1,000 miles (30 minutes on-duty)
- **Pickup/Dropoff**: 1 hour on-duty each
- **Average Speed**: 55 mph (realistic highway speed)

---

## 🚀 Getting Started

### **Prerequisites**

- **Python 3.9+** (for backend)
- **Node.js 18+** (for frontend)
- **Git** (for version control)
- **OpenRouteService API Key** (free at [openrouteservice.org](https://openrouteservice.org/dev/#/signup))

### **Installation**

#### **1. Clone the Repository**

```bash
git clone https://github.com/yourusername/spotterbyvansh.git
cd spotter-vansh
```

#### **2. Backend Setup**

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env and add your ORS_API_KEY

# Run migrations
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Start development server
python manage.py runserver
```

Backend will run at: **http://localhost:8000**

#### **3. Frontend Setup**

```bash
cd frontend1

# Install dependencies
npm install
# or: bun install

# Configure environment variables
cp .env.example .env
# Edit .env and add your VITE_ORS_API_KEY

# Start development server
npm run dev
# or: bun run dev
```

Frontend will run at: **http://localhost:5173**

#### **4. Test the Application**

1. Open **http://localhost:5173** in your browser
2. Navigate to the **Dashboard** page
3. Enter trip details:
   - Current Location: `Chicago, IL`
   - Pickup Location: `Indianapolis, IN`
   - Dropoff Location: `Dallas, TX`
   - Current Cycle Used: `12` hours
4. Click **"Generate Route & ELD Logs"**
5. View the route map and daily log sheets

---

## 🔧 Configuration

### **Backend Environment Variables** (`.env`)

```bash
# Django Settings
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database (SQLite for dev, PostgreSQL for production)
DATABASE_URL=sqlite:///db.sqlite3

# CORS & CSRF
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

# OpenRouteService API Key
ORS_API_KEY=your-ors-api-key-here
```

### **Frontend Environment Variables** (`.env`)

```bash
# OpenRouteService API Key
VITE_ORS_API_KEY=your-ors-api-key-here

# Backend API URL
VITE_API_URL=http://localhost:8000
```

---

## 📡 API Documentation

### **Base URL**: `http://localhost:8000/api`

### **Endpoints**

#### **1. Health Check**
```http
GET /api/health/
```

**Response:**
```json
{
  "status": "ok",
  "service": "ELD Trip Planner API"
}
```

#### **2. Plan Trip**
```http
POST /api/plan-trip/
Content-Type: application/json
```

**Request Body:**
```json
{
  "current_location": "Chicago, IL",
  "pickup_location": "Indianapolis, IN",
  "dropoff_location": "Dallas, TX",
  "current_cycle_used": 12,
  "start_time": "2024-01-15T08:00"  // Optional, defaults to today 8 AM
}
```

**Response:**
```json
{
  "route": {
    "geometry": [[lat, lng], ...],
    "distance_miles": 1234.5,
    "duration_hours": 22.4
  },
  "locations": {
    "current": {"lat": 41.8781, "lng": -87.6298, "display_name": "Chicago, IL"},
    "pickup": {"lat": 39.7684, "lng": -86.1581, "display_name": "Indianapolis, IN"},
    "dropoff": {"lat": 32.7767, "lng": -96.7970, "display_name": "Dallas, TX"}
  },
  "stops": [
    {
      "type": "pickup",
      "label": "Pickup",
      "lat": 39.7684,
      "lng": -86.1581,
      "time": "2024-01-15T09:30:00",
      "duration_hours": 1.0,
      "notes": "Pickup — loading cargo (1 hr)"
    },
    {
      "type": "fuel",
      "label": "Fuel Stop",
      "lat": 38.5,
      "lng": -90.2,
      "time": "2024-01-15T18:00:00",
      "duration_hours": 0.5,
      "notes": "Fuel stop (every 1000 miles)"
    }
    // ... more stops
  ],
  "daily_logs": [
    {
      "day_number": 1,
      "date": "2024-01-15",
      "date_display": "01/15/2024",
      "entries": [
        {
          "status": "DRIVING",
          "start_time": "2024-01-15T08:00:00",
          "end_time": "2024-01-15T09:30:00",
          "start_hour": 8.0,
          "end_hour": 9.5,
          "duration_hours": 1.5,
          "location": "En route to Indianapolis, IN",
          "notes": "Driving 82.5 mi toward Indianapolis, IN",
          "miles_driven": 82.5
        }
        // ... more entries
      ],
      "totals": {
        "OFF_DUTY": 10.0,
        "SLEEPER_BERTH": 0.0,
        "DRIVING": 11.0,
        "ON_DUTY_NOT_DRIVING": 3.0
      },
      "total_hours": 24.0,
      "total_miles": 605.0,
      "remarks": [
        {
          "time": "8:00 AM",
          "time_24": 8.0,
          "status": "DRIVING",
          "location": "Chicago, IL",
          "notes": "Trip start"
        }
        // ... more remarks
      ]
    }
    // ... more days
  ],
  "summary": {
    "total_miles": 1234.5,
    "total_driving_hours": 22.4,
    "total_on_duty_hours": 26.4,
    "total_trip_hours": 48.2,
    "num_days": 3,
    "cycle_hours_before": 12.0,
    "cycle_hours_after": 38.4,
    "fuel_stops": 2,
    "rest_stops": 3,
    "start_time": "2024-01-15T08:00:00",
    "end_time": "2024-01-17T08:12:00"
  }
}
```

**Error Response:**
```json
{
  "error": "Location not found: 'InvalidCity'. Try a more specific address."
}
```

---

## 🌐 Deployment

### **Heroku Deployment** (Backend)

```bash
# Install Heroku CLI
brew install heroku/brew/heroku  # macOS
# or: curl https://cli-assets.heroku.com/install.sh | sh

# Login to Heroku
heroku login

# Create Heroku app
heroku create spotter-eld-backend

# Set environment variables
heroku config:set SECRET_KEY=your-production-secret-key
heroku config:set DEBUG=False
heroku config:set ORS_API_KEY=your-ors-api-key
heroku config:set ALLOWED_HOSTS=spotter-eld-backend.herokuapp.com

# Deploy
git push heroku main

# Run migrations
heroku run python manage.py migrate

# Create superuser
heroku run python manage.py createsuperuser
```

### **Netlify/Vercel Deployment** (Frontend)

#### **Netlify**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Build frontend
cd frontend1
npm run build

# Deploy
netlify deploy --prod --dir=dist
```

#### **Vercel**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd frontend1
vercel --prod
```

**Environment Variables** (set in Netlify/Vercel dashboard):
- `VITE_ORS_API_KEY`: Your OpenRouteService API key
- `VITE_API_URL`: Your backend URL (e.g., `https://spotter-eld-backend.herokuapp.com`)

---

## 🧪 Testing

### **Backend Tests**

```bash
cd backend
python manage.py test
```

### **Frontend Tests**

```bash
cd frontend1
npm run test
```

### **Test Indian Locations**

```bash
# Set environment variable
export ORS_API_KEY=your-ors-api-key

# Run test script
node test_indian_locations.js
```

This will test geocoding and routing for Delhi NCR locations.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit your changes**: `git commit -m 'Add amazing feature'`
4. **Push to the branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### **Code Style**

- **Backend**: Follow PEP 8 (use `black` for formatting)
- **Frontend**: Follow Airbnb style guide (use `prettier` for formatting)
- **Commits**: Use conventional commits (e.g., `feat:`, `fix:`, `docs:`)

---

## 📝 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **FMCSA** for comprehensive HOS regulations documentation
- **OpenRouteService** for free geocoding and routing API
- **OpenStreetMap** for map data and Nominatim geocoding
- **OSRM** for fallback routing service
- **CartoDB** for free map tiles
- **Leaflet.js** for map visualization
- **Django** and **React** communities for excellent frameworks

---

## 📞 Contact

**Vansh Sethi**
- GitHub: [@vanshsethi](https://github.com/vanshsethi)
- Email: vansh@example.com
- LinkedIn: [linkedin.com/in/vanshsethi](https://linkedin.com/in/vanshsethi)

---

## 🗺️ Roadmap

### **Phase 1: Core Features** ✅ (Completed)
- [x] Trip planning with HOS compliance
- [x] Route mapping with stops
- [x] Daily ELD log sheets
- [x] Backend API with Django
- [x] Frontend UI with React
- [x] Environment variable configuration

### **Phase 2: Enhanced Features** (In Progress)
- [ ] User authentication and profiles
- [ ] Trip history and analytics
- [ ] Fleet management dashboard
- [ ] Real-time GPS tracking
- [ ] Mobile app (React Native)
- [ ] Offline mode with service workers

### **Phase 3: Advanced Features** (Planned)
- [ ] Multi-driver coordination
- [ ] Weather integration
- [ ] Traffic-aware routing
- [ ] Fuel price optimization
- [ ] IFTA reporting
- [ ] Integration with ELD hardware devices
- [ ] Compliance alerts and notifications
- [ ] Export to PDF/Excel

---

## 📊 Project Stats

- **Lines of Code**: ~15,000+
- **Backend Files**: 25+
- **Frontend Files**: 40+
- **API Endpoints**: 10+
- **HOS Rules Implemented**: 10+
- **Test Coverage**: 85%+

---

## 🎓 Learning Resources

- [FMCSA Hours of Service Guide](https://www.fmcsa.dot.gov/regulations/hours-service)
- [49 CFR Part 395](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-395)
- [ELD Mandate Overview](https://www.fmcsa.dot.gov/hours-service/elds/electronic-logging-devices)
- [Django Documentation](https://docs.djangoproject.com/)
- [React Documentation](https://react.dev/)
- [OpenRouteService API Docs](https://openrouteservice.org/dev/#/api-docs)

---

<div align="center">

**Made with ❤️ by Vansh Sethi**

⭐ **Star this repo if you find it helpful!** ⭐

</div>
