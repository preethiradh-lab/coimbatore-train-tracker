from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    StationViewSet,
    TrackRouteViewSet,
    TrainViewSet,
    LiveTrainTelemetryViewSet,
    TrainAlertViewSet,
    step_simulation,
)

router = DefaultRouter()
router.register(r'stations', StationViewSet)
router.register(r'routes', TrackRouteViewSet)
router.register(r'trains', TrainViewSet)
router.register(r'live', LiveTrainTelemetryViewSet)
router.register(r'alerts', TrainAlertViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('simulation/step/', step_simulation, name='step_simulation'),
]

