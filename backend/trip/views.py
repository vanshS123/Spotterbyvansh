from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from datetime import datetime
import traceback

from .hos_engine import calculate_trip_plan


@api_view(["GET"])
def health_check(request):
    return Response({"status": "ok", "service": "ELD Trip Planner API"})


@api_view(["POST"])
def plan_trip(request):
    """
    POST /api/plan-trip/
    {
        "current_location": "Chicago, IL",
        "pickup_location":  "Indianapolis, IN",
        "dropoff_location": "Louisville, KY",
        "current_cycle_used": 24,
        "start_time": "2024-01-15T08:00"   // optional, defaults to today 08:00
    }
    """
    data = request.data

    # Validate required fields
    for field in ["current_location", "pickup_location", "dropoff_location"]:
        if not str(data.get(field, "")).strip():
            return Response(
                {"error": f"'{field}' is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    try:
        cycle_used = float(data.get("current_cycle_used", 0))
    except (ValueError, TypeError):
        return Response(
            {"error": "current_cycle_used must be a number."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not (0 <= cycle_used < 70):
        return Response(
            {"error": "current_cycle_used must be between 0 and 69."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    start_time_str = str(data.get("start_time", "")).strip()
    if start_time_str:
        try:
            start_time = datetime.fromisoformat(start_time_str)
        except ValueError:
            return Response(
                {"error": "Invalid start_time. Use ISO 8601 format e.g. 2024-01-15T08:00"},
                status=status.HTTP_400_BAD_REQUEST,
            )
    else:
        start_time = datetime.now().replace(hour=8, minute=0, second=0, microsecond=0)

    try:
        result = calculate_trip_plan(
            current_location=data["current_location"].strip(),
            pickup_location=data["pickup_location"].strip(),
            dropoff_location=data["dropoff_location"].strip(),
            current_cycle_used_hours=cycle_used,
            start_time=start_time,
        )
        return Response(result, status=status.HTTP_200_OK)

    except ValueError as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception:
        traceback.print_exc()
        return Response(
            {"error": "An unexpected error occurred. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
