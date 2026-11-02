from rest_framework import serializers
from .models import Station, TrackRoute, Train, LiveTrainTelemetry, TrainAlert

class StationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Station
        fields = '__all__'

class TrackRouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrackRoute
        fields = '__all__'

class TrainSerializer(serializers.ModelSerializer):
    source_station_name = serializers.ReadOnlyField(source='source_station.name')
    dest_station_name = serializers.ReadOnlyField(source='dest_station.name')

    class Meta:
        model = Train
        fields = '__all__'

class LiveTrainTelemetrySerializer(serializers.ModelSerializer):
    train_number = serializers.ReadOnlyField(source='train.train_number')
    train_name = serializers.ReadOnlyField(source='train.name')
    train_type = serializers.ReadOnlyField(source='train.train_type')
    source_station_code = serializers.ReadOnlyField(source='train.source_station.code')
    dest_station_code = serializers.ReadOnlyField(source='train.dest_station.code')
    next_station_name = serializers.ReadOnlyField(source='next_station.name')

    class Meta:
        model = LiveTrainTelemetry
        fields = [
            'id',
            'train_number',
            'train_name',
            'train_type',
            'source_station_code',
            'dest_station_code',
            'latitude',
            'longitude',
            'speed_kmh',
            'heading_deg',
            'delay_minutes',
            'current_status',
            'next_station_name',
            'eta_next_station',
            'last_updated',
        ]

class TrainAlertSerializer(serializers.ModelSerializer):
    train_number = serializers.ReadOnlyField(source='train.train_number')
    train_name = serializers.ReadOnlyField(source='train.name')

    class Meta:
        model = TrainAlert
        fields = '__all__'

