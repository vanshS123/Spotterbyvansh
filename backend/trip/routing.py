"""
Routing service — uses OpenRouteService for geocoding + directions.
Falls back to OSRM (no key needed) if ORS fails.
"""

import requests
from django.conf import settings
from typing import Optional, Tuple, List

ORS_BASE = "https://api.openrouteservice.org"
OSRM_BASE = "https://router.project-osrm.org"


def geocode(address: str) -> Tuple[float, float]:
    """
    Returns (lat, lng) for a given address string.
    Tries ORS first, falls back to Nominatim.
    """
    api_key = getattr(settings, "ORS_API_KEY", "")

    if api_key:
        try:
            resp = requests.get(
                f"{ORS_BASE}/geocode/search",
                params={"api_key": api_key, "text": address, "size": 1},
                timeout=10,
            )
            resp.raise_for_status()
            data = resp.json()
            features = data.get("features", [])
            if features:
                coords = features[0]["geometry"]["coordinates"]
                return coords[1], coords[0]  # lat, lng
        except Exception:
            pass

    # Fallback: Nominatim (OpenStreetMap)
    resp = requests.get(
        "https://nominatim.openstreetmap.org/search",
        params={"q": address, "format": "json", "limit": 1},
        headers={"User-Agent": "ELD-Trip-Planner/1.0"},
        timeout=10,
    )
    resp.raise_for_status()
    data = resp.json()
    if not data:
        raise ValueError(f"Could not geocode address: {address}")
    return float(data[0]["lat"]), float(data[0]["lon"])


def get_route(
    coords: List[Tuple[float, float]]
) -> dict:
    """
    Get route between a list of (lat, lng) waypoints.
    Returns: {
        "distance_miles": float,
        "duration_hours": float,
        "geometry": [[lat, lng], ...],   # polyline points
        "legs": [{"miles": float, "duration_hrs": float}, ...]
    }
    Tries ORS first, falls back to OSRM.
    """
    api_key = getattr(settings, "ORS_API_KEY", "")

    if api_key:
        try:
            return _ors_route(coords, api_key)
        except Exception:
            pass

    return _osrm_route(coords)


def _ors_route(coords: List[Tuple[float, float]], api_key: str) -> dict:
    """OpenRouteService directions."""
    # ORS expects [lng, lat]
    ors_coords = [[lng, lat] for lat, lng in coords]

    resp = requests.post(
        f"{ORS_BASE}/v2/directions/driving-hgv/geojson",
        json={
            "coordinates": ors_coords,
            "instructions": False,
            "geometry_simplify": False,
        },
        headers={"Authorization": api_key, "Content-Type": "application/json"},
        timeout=30,
    )
    resp.raise_for_status()
    data = resp.json()

    feature = data["features"][0]
    props = feature["properties"]
    summary = props["summary"]

    distance_m = summary["distance"]
    duration_s = summary["duration"]

    # Geometry: list of [lng, lat] → convert to [lat, lng]
    geometry = [
        [pt[1], pt[0]]
        for pt in feature["geometry"]["coordinates"]
    ]

    # Per-leg breakdown
    legs = []
    for seg in props.get("segments", []):
        legs.append({
            "miles": seg["distance"] * 0.000621371,
            "duration_hrs": seg["duration"] / 3600,
        })

    return {
        "distance_miles": distance_m * 0.000621371,
        "duration_hours": duration_s / 3600,
        "geometry": geometry,
        "legs": legs,
    }


def _osrm_route(coords: List[Tuple[float, float]]) -> dict:
    """OSRM fallback — no API key needed."""
    # OSRM expects lng,lat;lng,lat
    coord_str = ";".join(f"{lng},{lat}" for lat, lng in coords)

    resp = requests.get(
        f"{OSRM_BASE}/route/v1/driving/{coord_str}",
        params={"overview": "full", "geometries": "geojson", "steps": "false"},
        timeout=30,
    )
    resp.raise_for_status()
    data = resp.json()

    if data.get("code") != "Ok":
        raise ValueError(f"OSRM error: {data.get('message', 'unknown')}")

    route = data["routes"][0]
    distance_m = route["distance"]
    duration_s = route["duration"]

    geometry = [
        [pt[1], pt[0]]
        for pt in route["geometry"]["coordinates"]
    ]

    # OSRM legs
    legs = []
    for leg in route.get("legs", []):
        legs.append({
            "miles": leg["distance"] * 0.000621371,
            "duration_hrs": leg["duration"] / 3600,
        })

    return {
        "distance_miles": distance_m * 0.000621371,
        "duration_hours": duration_s / 3600,
        "geometry": geometry,
        "legs": legs,
    }
