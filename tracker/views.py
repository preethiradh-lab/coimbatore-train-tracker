import math
import random
from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Station, TrackRoute, Train, LiveTrainTelemetry, TrainAlert
from .serializers import (
    StationSerializer,
    TrackRouteSerializer,
    TrainSerializer,
    LiveTrainTelemetrySerializer,
    TrainAlertSerializer,
)

class StationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Station.objects.all().order_by('name')
    serializer_class = StationSerializer

class TrackRouteViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TrackRoute.objects.all()
    serializer_class = TrackRouteSerializer

class TrainViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Train.objects.filter(active_in_region=True)
    serializer_class = TrainSerializer

class LiveTrainTelemetryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = LiveTrainTelemetry.objects.select_related('train', 'next_station').all()
    serializer_class = LiveTrainTelemetrySerializer

class TrainAlertViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TrainAlert.objects.filter(is_active=True).order_by('-created_at')
    serializer_class = TrainAlertSerializer


def calculate_bearing(lat1, lon1, lat2, lon2):
    """Calculates bearing angle in degrees between two geographic coordinates."""
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    diff_lon = math.radians(lon2 - lon1)
    x = math.sin(diff_lon) * math.cos(lat2_rad)
    y = math.cos(lat1_rad) * math.sin(lat2_rad) - (math.sin(lat1_rad) * math.cos(lat2_rad) * math.cos(diff_lon))
    initial_bearing = math.atan2(x, y)
    initial_bearing = math.degrees(initial_bearing)
    compass_bearing = (initial_bearing + 360) % 360
    return compass_bearing


@api_view(['POST'])
def step_simulation(request):
    """
    Step the live simulation forward by progressing trains along their routes.
    Useful for demonstration and for powering the real-time front-end moving trains.
    """
    telemetries = LiveTrainTelemetry.objects.select_related('train').all()
    routes = TrackRoute.objects.all()

    if not routes.exists() or not telemetries.exists():
        return Response({'status': 'no_data', 'message': 'Run seed_coimbatore_data first.'})

    updated_data = []

    for item in telemetries:
        route = routes.first() # Coimbatore rail corridor
        coords = route.coordinates_json

        # Find closest point index in route
        best_idx = 0
        min_dist = float('inf')
        for idx, pt in enumerate(coords):
            # pt is [lng, lat]
            dist = (pt[1] - item.latitude) ** 2 + (pt[0] - item.longitude) ** 2
            if dist < min_dist:
                min_dist = dist
                best_idx = idx

        # Determine train direction: alternate odd/even train numbers
        direction = 1 if int(item.train.train_number[-1]) % 2 == 0 else -1
        next_idx = (best_idx + direction) % len(coords)

        target_pt = coords[next_idx]
        prev_lat, prev_lng = item.latitude, item.longitude
        new_lng, new_lat = target_pt[0], target_pt[1]

        # Calculate heading
        heading = calculate_bearing(prev_lat, prev_lng, new_lat, new_lng)
        
        # Vary speed dynamically around 45 - 95 km/h
        new_speed = round(random.uniform(45.0, 95.0), 1)

        item.latitude = new_lat
        item.longitude = new_lng
        item.heading_deg = heading
        item.speed_kmh = new_speed
        item.save()

        updated_data.append(LiveTrainTelemetrySerializer(item).data)

    return Response({
        'status': 'success',
        'message': f'Updated {len(updated_data)} trains along Coimbatore corridor',
        'trains': updated_data
    })
