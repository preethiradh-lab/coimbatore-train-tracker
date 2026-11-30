from django.core.management.base import BaseCommand
from tracker.models import Station, TrackRoute, Train, LiveTrainTelemetry, TrainAlert

class Command(BaseCommand):
    help = 'Seeds realistic railway stations, high-resolution curved track corridor, and active trains for Coimbatore'

    def handle(self, *args, **options):
        self.stdout.write("Seeding Coimbatore Railway Data...")

        # 1. Real Stations along the Palakkad - Coimbatore - Tiruppur Mainline
        stations_data = [
            {"code": "PGT", "name": "Palakkad Junction", "latitude": 10.7937, "longitude": 76.6548, "is_major_junction": True},
            {"code": "KJKD", "name": "Kanjikode", "latitude": 10.7997, "longitude": 76.7115, "is_major_junction": False},
            {"code": "PLL", "name": "Parli", "latitude": 10.8252, "longitude": 76.7724, "is_major_junction": False},
            {"code": "WRA", "name": "Walayar", "latitude": 10.8492, "longitude": 76.8483, "is_major_junction": False},
            {"code": "ETMD", "name": "Ettimadai", "latitude": 10.8794, "longitude": 76.9063, "is_major_junction": False},
            {"code": "MDKI", "name": "Madukkarai", "latitude": 10.9015, "longitude": 76.9567, "is_major_junction": False},
            {"code": "PTJ", "name": "Podanur Junction", "latitude": 10.9631, "longitude": 76.9744, "is_major_junction": True},
            {"code": "CBE", "name": "Coimbatore Main Junction", "latitude": 11.0016, "longitude": 76.9628, "is_major_junction": True},
            {"code": "CBF", "name": "Coimbatore North", "latitude": 11.0264, "longitude": 76.9532, "is_major_junction": False},
            {"code": "PLMD", "name": "Pilamedu", "latitude": 11.0345, "longitude": 77.0123, "is_major_junction": False},
            {"code": "SHI", "name": "Singanallur", "latitude": 11.0003, "longitude": 77.0278, "is_major_junction": False},
            {"code": "IGU", "name": "Irugur Junction", "latitude": 10.9995, "longitude": 77.0655, "is_major_junction": True},
            {"code": "SUU", "name": "Sulur Road", "latitude": 11.0180, "longitude": 77.1260, "is_major_junction": False},
            {"code": "SNO", "name": "Somanur", "latitude": 11.0450, "longitude": 77.1650, "is_major_junction": False},
            {"code": "VNJ", "name": "Vanjipalayam", "latitude": 11.0720, "longitude": 77.2410, "is_major_junction": False},
            {"code": "TUP", "name": "Tiruppur", "latitude": 11.1085, "longitude": 77.3411, "is_major_junction": True},
        ]

        station_objs = {}
        for s in stations_data:
            obj, _ = Station.objects.update_or_create(
                code=s['code'],
                defaults={
                    'name': s['name'],
                    'latitude': s['latitude'],
                    'longitude': s['longitude'],
                    'is_major_junction': s['is_major_junction'],
                }
            )
            station_objs[s['code']] = obj

        # 2. High-resolution smooth railway track geometry (broad-gauge track curve)
        # Format: [longitude, latitude] for GeoJSON
        cbe_corridor_dense = [
            # Palakkad to Walayar (Kerala - TN border foothills)
            [76.6548, 10.7937],
            [76.6720, 10.7950],
            [76.6900, 10.7972],
            [76.7115, 10.7997], # Kanjikode
            [76.7320, 10.8040],
            [76.7550, 10.8120],
            [76.7724, 10.8252], # Parli
            [76.7950, 10.8320],
            [76.8200, 10.8410],
            [76.8483, 10.8492], # Walayar
            # Walayar to Madukkarai (Pass through Palakkad Gap)
            [76.8650, 10.8560],
            [76.8850, 10.8670],
            [76.9063, 10.8794], # Ettimadai
            [76.9250, 10.8870],
            [76.9420, 10.8930],
            [76.9567, 10.9015], # Madukkarai
            # Madukkarai to Podanur
            [76.9620, 10.9160],
            [76.9680, 10.9320],
            [76.9720, 10.9480],
            [76.9744, 10.9631], # Podanur Junction
            # Podanur to Coimbatore Main
            [76.9720, 10.9750],
            [76.9680, 10.9870],
            [76.9640, 10.9950],
            [76.9628, 11.0016], # Coimbatore Main Jn
            # Coimbatore Main to North & Peelamedu
            [76.9580, 11.0140],
            [76.9532, 11.0264], # Coimbatore North
            [76.9680, 11.0310],
            [76.9850, 11.0335],
            [77.0123, 11.0345], # Peelamedu
            # Towards Irugur Junction
            [77.0350, 11.0220],
            [77.0500, 11.0110],
            [77.0655, 10.9995], # Irugur Junction
            # Irugur to Somanur
            [77.0850, 11.0060],
            [77.1050, 11.0120],
            [77.1260, 11.0180], # Sulur Road
            [77.1450, 11.0310],
            [77.1650, 11.0450], # Somanur
            # Somanur to Tiruppur
            [77.1900, 11.0550],
            [77.2150, 11.0630],
            [77.2410, 11.0720], # Vanjipalayam
            [77.2750, 11.0840],
            [77.3100, 11.0960],
            [77.3411, 11.1085], # Tiruppur
        ]

        TrackRoute.objects.update_or_create(
            name="Palakkad - Coimbatore - Tiruppur Main Line",
            defaults={
                'description': 'Primary Southern Railway broad-gauge track spanning Coimbatore district.',
                'coordinates_json': cbe_corridor_dense
            }
        )

        # 3. Trains with initial realistic positions along this dense line
        trains_data = [
            {
                "number": "20643",
                "name": "Coimbatore - Chennai Vande Bharat Express",
                "type": "VANDE_BHARAT",
                "src": "CBE",
                "dest": "TUP",
                "lat": 11.0345,
                "lng": 77.0123,
                "speed": 88.0,
                "heading": 65.0,
                "status": "Accelerating past Peelamedu",
                "next": "TUP",
                "delay": 0,
            },
            {
                "number": "12675",
                "name": "Kovai Superfast Express",
                "type": "INTERCITY",
                "src": "CBE",
                "dest": "TUP",
                "lat": 11.0016,
                "lng": 76.9628,
                "speed": 22.0,
                "heading": 40.0,
                "status": "Departed CBE Platform 1",
                "next": "TUP",
                "delay": 2,
            },
            {
                "number": "12678",
                "name": "Ernakulam - Bengaluru InterCity Express",
                "type": "INTERCITY",
                "src": "PGT",
                "dest": "TUP",
                "lat": 10.9631,
                "lng": 76.9744,
                "speed": 62.0,
                "heading": 350.0,
                "status": "Passing Podanur Jn",
                "next": "CBE",
                "delay": 8,
            },
            {
                "number": "06806",
                "name": "Palakkad - Coimbatore MEMU Passenger",
                "type": "PASSENGER",
                "src": "PGT",
                "dest": "CBE",
                "lat": 10.8794,
                "lng": 76.9063,
                "speed": 45.0,
                "heading": 48.0,
                "status": "Arrived Ettimadai Station",
                "next": "MDKI",
                "delay": 1,
            },
            {
                "number": "16618",
                "name": "Coimbatore - Rameswaram Express",
                "type": "EXPRESS",
                "src": "CBE",
                "dest": "PTJ",
                "lat": 10.9870,
                "lng": 76.9680,
                "speed": 54.0,
                "heading": 170.0,
                "status": "En Route to Podanur",
                "next": "PTJ",
                "delay": 0,
            }
        ]

        for t in trains_data:
            train_obj, _ = Train.objects.update_or_create(
                train_number=t['number'],
                defaults={
                    'name': t['name'],
                    'train_type': t['type'],
                    'source_station': station_objs[t['src']],
                    'dest_station': station_objs[t['dest']],
                    'active_in_region': True
                }
            )

            LiveTrainTelemetry.objects.update_or_create(
                train=train_obj,
                defaults={
                    'latitude': t['lat'],
                    'longitude': t['lng'],
                    'speed_kmh': t['speed'],
                    'heading_deg': t['heading'],
                    'delay_minutes': t['delay'],
                    'current_status': t['status'],
                    'next_station': station_objs.get(t['next']),
                    'eta_next_station': '12 mins',
                }
            )

        # 4. Realistic passenger & railway alerts
        TrainAlert.objects.get_or_create(
            train=Train.objects.get(train_number="12678"),
            title="Running 8 Mins Late",
            message="Train 12678 speed regulated due to track inspection work near Podanur Junction.",
            severity="DELAY"
        )
        TrainAlert.objects.get_or_create(
            train=Train.objects.get(train_number="12675"),
            title="Platform Change at Coimbatore Main",
            message="Kovai Superfast Express will now depart from Platform 2 instead of Platform 1.",
            severity="PLATFORM"
        )
        TrainAlert.objects.get_or_create(
            train=Train.objects.get(train_number="20643"),
            title="On Time & Priority Clearance",
            message="Coimbatore - Chennai Vande Bharat is running on schedule with green signal clearance.",
            severity="INFO"
        )

        self.stdout.write(self.style.SUCCESS("Successfully seeded high-resolution Coimbatore railway network!"))
