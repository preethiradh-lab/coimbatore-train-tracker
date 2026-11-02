from django.db import models

class Station(models.Model):
    code = models.CharField(max_length=10, unique=True)  # e.g. CBE, PTJ, CBF
    name = models.CharField(max_length=100)              # e.g. Coimbatore Main Junction
    latitude = models.FloatField()
    longitude = models.FloatField()
    zone = models.CharField(max_length=50, default='Southern Railway (SR)')
    division = models.CharField(max_length=50, default='Salem (SA)')
    is_major_junction = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.name} ({self.code})"

class TrackRoute(models.Model):
    name = models.CharField(max_length=120)  # e.g. CBE-PTJ-PGT Corridor, CBE-CBF-TUP Corridor
    description = models.TextField(blank=True)
    # GeoJSON coordinates polyline list: [[lng, lat], [lng, lat], ...]
    coordinates_json = models.JSONField(help_text="List of [lng, lat] coordinate points for the rail track")

    def __str__(self):
        return self.name

class Train(models.Model):
    TRAIN_TYPES = [
        ('VANDE_BHARAT', 'Vande Bharat Express'),
        ('INTERCITY', 'Intercity Superfast'),
        ('EXPRESS', 'Express / Mail'),
        ('PASSENGER', 'MEMU / Passenger'),
        ('FREIGHT', 'Freight Train'),
    ]

    train_number = models.CharField(max_length=10, unique=True) # e.g. 20643
    name = models.CharField(max_length=120)                      # e.g. Coimbatore - Chennai Vande Bharat
    train_type = models.CharField(max_length=20, choices=TRAIN_TYPES, default='EXPRESS')
    source_station = models.ForeignKey(Station, related_name='originating_trains', on_delete=models.CASCADE)
    dest_station = models.ForeignKey(Station, related_name='terminating_trains', on_delete=models.CASCADE)
    active_in_region = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.train_number} - {self.name}"

class LiveTrainTelemetry(models.Model):
    train = models.OneToOneField(Train, related_name='live_status', on_delete=models.CASCADE)
    latitude = models.FloatField()
    longitude = models.FloatField()
    speed_kmh = models.FloatField(default=0.0)
    heading_deg = models.FloatField(default=0.0) # Angle 0-360 for train icon direction
    delay_minutes = models.IntegerField(default=0)
    current_status = models.CharField(max_length=120, default='On Schedule')
    next_station = models.ForeignKey(Station, related_name='incoming_trains', on_delete=models.SET_NULL, null=True, blank=True)
    eta_next_station = models.CharField(max_length=50, blank=True)
    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.train.train_number}: {self.latitude}, {self.longitude} ({self.speed_kmh} km/h)"

class TrainAlert(models.Model):
    SEVERITY_CHOICES = [
        ('INFO', 'Informational'),
        ('WARNING', 'Warning'),
        ('DELAY', 'Delay Alert'),
        ('PLATFORM', 'Platform Change'),
    ]

    train = models.ForeignKey(Train, related_name='alerts', on_delete=models.CASCADE)
    title = models.CharField(max_length=150)
    message = models.TextField()
    severity = models.CharField(max_length=15, choices=SEVERITY_CHOICES, default='INFO')
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"[{self.severity}] {self.train.train_number}: {self.title}"
