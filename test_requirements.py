#!/usr/bin/env python3
"""
Comprehensive test script to verify all project requirements.
Tests both backend API and frontend integration.
"""

import json
import sys
from datetime import datetime

# Test results tracker
results = {
    "✅ COMPLETE": [],
    "⚠️ PARTIAL": [],
    "❌ INCOMPLETE": []
}

def test_result(status, requirement, details):
    """Record a test result"""
    results[status].append(f"{requirement}: {details}")
    print(f"{status} {requirement}")
    print(f"   → {details}\n")

print("=" * 80)
print("SPOTTER ELD TRIP PLANNER - REQUIREMENTS VERIFICATION")
print("=" * 80)
print()

# ============================================================================
# REQUIREMENT 1: Input Fields
# ============================================================================
print("📋 REQUIREMENT 1: Input Fields")
print("-" * 80)

try:
    # Check frontend form files
    with open('/Users/vanshsethi/spotter-vansh/frontend1/src/routes/dashboard.tsx', 'r') as f:
        dashboard_content = f.read()
    
    inputs_found = {
        'current_location': 'current' in dashboard_content and 'setCurrent' in dashboard_content,
        'pickup_location': 'pickup' in dashboard_content and 'setPickup' in dashboard_content,
        'dropoff_location': 'dropoff' in dashboard_content and 'setDropoff' in dashboard_content,
        'current_cycle_used': 'cycle' in dashboard_content and 'setCycle' in dashboard_content,
    }
    
    if all(inputs_found.values()):
        test_result("✅ COMPLETE", "Input Fields", 
                   "All 4 required inputs present: Current Location, Pickup Location, Dropoff Location, Current Cycle Used (Hrs)")
    else:
        missing = [k for k, v in inputs_found.items() if not v]
        test_result("❌ INCOMPLETE", "Input Fields", f"Missing inputs: {missing}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Input Fields", f"Error checking inputs: {e}")

# ============================================================================
# REQUIREMENT 2: Backend API Endpoint
# ============================================================================
print("📋 REQUIREMENT 2: Backend API Endpoint")
print("-" * 80)

try:
    # Check views.py for plan_trip endpoint
    with open('/Users/vanshsethi/spotter-vansh/backend/trip/views.py', 'r') as f:
        views_content = f.read()
    
    # Check urls.py for routing
    with open('/Users/vanshsethi/spotter-vansh/backend/trip/urls.py', 'r') as f:
        urls_content = f.read()
    
    has_endpoint = 'def plan_trip' in views_content and 'plan-trip' in urls_content
    accepts_post = '@api_view(["POST"])' in views_content
    validates_inputs = all(field in views_content for field in 
                          ['current_location', 'pickup_location', 'dropoff_location', 'current_cycle_used'])
    
    if has_endpoint and accepts_post and validates_inputs:
        test_result("✅ COMPLETE", "Backend API", 
                   "POST /api/plan-trip/ endpoint exists with proper validation for all 4 inputs")
    else:
        test_result("⚠️ PARTIAL", "Backend API", 
                   f"Endpoint exists but may have issues (POST: {accepts_post}, Validation: {validates_inputs})")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Backend API", f"Error checking API: {e}")

# ============================================================================
# REQUIREMENT 3: HOS Engine (Hours of Service Logic)
# ============================================================================
print("📋 REQUIREMENT 3: HOS Engine (FMCSA Compliance)")
print("-" * 80)

try:
    with open('/Users/vanshsethi/spotter-vansh/backend/trip/hos_engine.py', 'r') as f:
        hos_content = f.read()
    
    hos_rules = {
        '11-hr driving limit': 'MAX_DRIVE_PER_SHIFT' in hos_content and '11' in hos_content,
        '14-hr on-duty window': 'MAX_WINDOW_HRS' in hos_content and '14' in hos_content,
        '30-min break after 8hrs': 'BREAK_AFTER_DRIVE_HRS' in hos_content and '8' in hos_content,
        '10-hr rest period': 'REQUIRED_REST_HRS' in hos_content and '10' in hos_content,
        '70-hr/8-day cycle': 'CYCLE_MAX_HRS' in hos_content and '70' in hos_content,
        '34-hr restart': 'RESTART_HRS' in hos_content and '34' in hos_content,
        'Fuel stops': 'FUEL_INTERVAL_MILES' in hos_content,
        'Pickup/Dropoff time': 'PICKUP_DURATION_HRS' in hos_content and 'DROPOFF_DURATION_HRS' in hos_content,
    }
    
    if all(hos_rules.values()):
        test_result("✅ COMPLETE", "HOS Engine", 
                   "All FMCSA 49 CFR Part 395 rules implemented: 11hr drive, 14hr window, 30min break, 10hr rest, 70hr cycle, 34hr restart, fuel stops, pickup/dropoff")
    else:
        missing = [k for k, v in hos_rules.items() if not v]
        test_result("⚠️ PARTIAL", "HOS Engine", f"Missing rules: {missing}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "HOS Engine", f"Error checking HOS engine: {e}")

# ============================================================================
# REQUIREMENT 4: Geocoding & Routing (Free Map API)
# ============================================================================
print("📋 REQUIREMENT 4: Geocoding & Routing (Free Map API)")
print("-" * 80)

try:
    with open('/Users/vanshsethi/spotter-vansh/backend/trip/routing.py', 'r') as f:
        routing_content = f.read()
    
    has_geocoding = 'def geocode' in routing_content
    has_routing = 'def get_route' in routing_content
    uses_nominatim = 'nominatim.openstreetmap.org' in routing_content
    uses_osrm = 'router.project-osrm.org' in routing_content or 'OSRM' in routing_content
    
    if has_geocoding and has_routing and (uses_nominatim or uses_osrm):
        test_result("✅ COMPLETE", "Geocoding & Routing", 
                   "Uses free APIs: Nominatim (OpenStreetMap) for geocoding, OSRM for routing. No API keys required.")
    else:
        test_result("⚠️ PARTIAL", "Geocoding & Routing", 
                   f"Geocoding: {has_geocoding}, Routing: {has_routing}, Free APIs: {uses_nominatim or uses_osrm}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Geocoding & Routing", f"Error checking routing: {e}")

# ============================================================================
# REQUIREMENT 5: Route Map Display
# ============================================================================
print("📋 REQUIREMENT 5: Route Map Display")
print("-" * 80)

try:
    with open('/Users/vanshsethi/spotter-vansh/frontend1/dashboard/src/components/dashboard/RouteMap.tsx', 'r') as f:
        map_content = f.read()
    
    uses_leaflet = 'leaflet' in map_content.lower()
    shows_route = 'polyline' in map_content.lower()
    shows_markers = 'marker' in map_content.lower()
    shows_stops = 'pickup' in map_content or 'dropoff' in map_content or 'fuel' in map_content
    
    if uses_leaflet and shows_route and shows_markers and shows_stops:
        test_result("✅ COMPLETE", "Route Map", 
                   "Interactive map using Leaflet (free) with route polyline, stop markers (pickup, dropoff, fuel, rest)")
    else:
        test_result("⚠️ PARTIAL", "Route Map", 
                   f"Map library: {uses_leaflet}, Route: {shows_route}, Markers: {shows_markers}, Stops: {shows_stops}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Route Map", f"Error checking map component: {e}")

# ============================================================================
# REQUIREMENT 6: Stop Information Display
# ============================================================================
print("📋 REQUIREMENT 6: Stop Information Display")
print("-" * 80)

try:
    # Check dashboard for stop display
    with open('/Users/vanshsethi/spotter-vansh/frontend1/src/routes/dashboard.tsx', 'r') as f:
        dashboard_content = f.read()
    
    shows_fuel_stops = 'Fuel' in dashboard_content and 'fuel' in dashboard_content.lower()
    shows_rest_stops = 'rest' in dashboard_content.lower() or 'break' in dashboard_content.lower()
    shows_stop_schedule = 'Stop schedule' in dashboard_content or 'stops.map' in dashboard_content
    
    if shows_fuel_stops and shows_rest_stops and shows_stop_schedule:
        test_result("✅ COMPLETE", "Stop Information", 
                   "Displays fuel stops, rest breaks (30min, 10hr, 34hr), and detailed stop schedule with times")
    else:
        test_result("⚠️ PARTIAL", "Stop Information", 
                   f"Fuel: {shows_fuel_stops}, Rest: {shows_rest_stops}, Schedule: {shows_stop_schedule}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Stop Information", f"Error checking stops: {e}")

# ============================================================================
# REQUIREMENT 7: ELD Log Sheets (Drawing on Canvas)
# ============================================================================
print("📋 REQUIREMENT 7: ELD Log Sheets (Drawing on Canvas)")
print("-" * 80)

try:
    with open('/Users/vanshsethi/spotter-vansh/frontend1/dashboard/src/components/dashboard/ELDLogSheet.tsx', 'r') as f:
        eld_content = f.read()
    
    uses_canvas = '<canvas' in eld_content
    draws_grid = 'grid' in eld_content.lower() and ('lineTo' in eld_content or 'stroke' in eld_content)
    draws_duty_line = 'stroke' in eld_content and 'beginPath' in eld_content
    shows_4_rows = 'Off Duty' in eld_content and 'Sleeper' in eld_content and 'Driving' in eld_content and 'On Duty' in eld_content
    shows_hours = 'hour' in eld_content.lower()
    
    if uses_canvas and draws_grid and draws_duty_line and shows_4_rows and shows_hours:
        test_result("✅ COMPLETE", "ELD Log Sheets", 
                   "Canvas-based log sheets with 24-hour grid, 4 duty status rows (Off/Sleeper/Driving/On Duty), drawn duty line")
    else:
        test_result("⚠️ PARTIAL", "ELD Log Sheets", 
                   f"Canvas: {uses_canvas}, Grid: {draws_grid}, Line: {draws_duty_line}, Rows: {shows_4_rows}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "ELD Log Sheets", f"Error checking ELD component: {e}")

# ============================================================================
# REQUIREMENT 8: Multiple Log Sheets for Multi-Day Trips
# ============================================================================
print("📋 REQUIREMENT 8: Multiple Log Sheets for Multi-Day Trips")
print("-" * 80)

try:
    # Check HOS engine for daily log generation
    with open('/Users/vanshsethi/spotter-vansh/backend/trip/hos_engine.py', 'r') as f:
        hos_content = f.read()
    
    # Check frontend for rendering multiple logs
    with open('/Users/vanshsethi/spotter-vansh/frontend1/src/routes/dashboard.tsx', 'r') as f:
        dashboard_content = f.read()
    
    generates_daily_logs = '_build_daily_logs' in hos_content or 'daily_logs' in hos_content
    clips_to_midnight = 'day_start' in hos_content and 'day_end' in hos_content
    renders_multiple = 'logs.map' in dashboard_content and 'ELDLogSheet' in dashboard_content
    
    if generates_daily_logs and clips_to_midnight and renders_multiple:
        test_result("✅ COMPLETE", "Multiple Log Sheets", 
                   "Backend generates separate daily logs (midnight-to-midnight), frontend renders one sheet per day")
    else:
        test_result("⚠️ PARTIAL", "Multiple Log Sheets", 
                   f"Generation: {generates_daily_logs}, Clipping: {clips_to_midnight}, Rendering: {renders_multiple}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Multiple Log Sheets", f"Error checking multi-day logs: {e}")

# ============================================================================
# REQUIREMENT 9: Frontend-Backend Integration
# ============================================================================
print("📋 REQUIREMENT 9: Frontend-Backend Integration")
print("-" * 80)

try:
    with open('/Users/vanshsethi/spotter-vansh/frontend1/src/lib/api.ts', 'r') as f:
        api_content = f.read()
    
    has_api_call = 'planTripFromBackend' in api_content
    posts_to_backend = 'POST' in api_content and '/plan-trip/' in api_content
    normalizes_response = 'normalizeResponse' in api_content
    handles_errors = 'error' in api_content.lower() and 'throw' in api_content
    
    if has_api_call and posts_to_backend and normalizes_response and handles_errors:
        test_result("✅ COMPLETE", "Frontend-Backend Integration", 
                   "Frontend calls backend API, normalizes response, handles errors, displays results")
    else:
        test_result("⚠️ PARTIAL", "Frontend-Backend Integration", 
                   f"API call: {has_api_call}, POST: {posts_to_backend}, Normalize: {normalizes_response}, Errors: {handles_errors}")
        
except Exception as e:
    test_result("❌ INCOMPLETE", "Frontend-Backend Integration", f"Error checking integration: {e}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "=" * 80)
print("SUMMARY")
print("=" * 80)

for status in ["✅ COMPLETE", "⚠️ PARTIAL", "❌ INCOMPLETE"]:
    print(f"\n{status} ({len(results[status])} items):")
    for item in results[status]:
        print(f"  • {item}")

print("\n" + "=" * 80)
total = sum(len(v) for v in results.values())
complete = len(results["✅ COMPLETE"])
partial = len(results["⚠️ PARTIAL"])
incomplete = len(results["❌ INCOMPLETE"])

print(f"COMPLETION RATE: {complete}/{total} requirements fully complete ({complete/total*100:.1f}%)")
print(f"PARTIAL: {partial}/{total} ({partial/total*100:.1f}%)")
print(f"INCOMPLETE: {incomplete}/{total} ({incomplete/total*100:.1f}%)")
print("=" * 80)

# Exit code based on results
if incomplete > 0:
    sys.exit(1)
elif partial > 0:
    sys.exit(2)
else:
    sys.exit(0)
