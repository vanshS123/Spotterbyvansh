from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
import uuid


class User(AbstractUser):
    """Extended user model for driver information"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    driver_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    avatar_url = models.URLField(blank=True)
    carrier_name = models.CharField(max_length=200, blank=True)
    truck_number = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users'

    def __str__(self):
        return f"{self.get_full_name()} ({self.driver_id})"


class Trip(models.Model):
    """Trip planning and tracking"""
    STATUS_CHOICES = [
        ('planned', 'Planned'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trips')
    
    # Locations
    current_location = models.CharField(max_length=500)
    pickup_location = models.CharField(max_length=500)
    dropoff_location = models.CharField(max_length=500)
    
    # Trip details
    total_distance_miles = models.DecimalField(max_digits=10, decimal_places=2)
    total_driving_hours = models.DecimalField(max_digits=6, decimal_places=2)
    total_trip_hours = models.DecimalField(max_digits=6, decimal_places=2)
    num_days = models.IntegerField()
    
    # HOS tracking
    cycle_hours_before = models.DecimalField(max_digits=5, decimal_places=2)
    cycle_hours_after = models.DecimalField(max_digits=5, decimal_places=2)
    cycle_type = models.CharField(max_length=10, default='70/8')  # '70/8' or '60/7'
    
    # Options
    allow_adverse_conditions = models.BooleanField(default=False)
    allow_16hour_exception = models.BooleanField(default=False)
    use_split_sleeper_berth = models.BooleanField(default=False)
    
    # Status and timestamps
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='planned')
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'trips'
        ordering = ['-created_at']

    def __str__(self):
        return f"Trip {self.id} - {self.pickup_location} to {self.dropoff_location}"


class TripStop(models.Model):
    """Individual stops within a trip"""
    STOP_TYPES = [
        ('pickup', 'Pickup'),
        ('dropoff', 'Dropoff'),
        ('fuel', 'Fuel Stop'),
        ('rest', 'Rest Break'),
        ('sleeper', 'Sleeper Berth'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='stops')
    
    stop_type = models.CharField(max_length=20, choices=STOP_TYPES)
    label = models.CharField(max_length=200)
    location = models.CharField(max_length=500, blank=True)
    
    at_mile = models.DecimalField(max_digits=10, decimal_places=2)
    duration_hours = models.DecimalField(max_digits=5, decimal_places=2)
    sequence = models.IntegerField()
    
    scheduled_time = models.DateTimeField(null=True, blank=True)
    actual_time = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'trip_stops'
        ordering = ['trip', 'sequence']

    def __str__(self):
        return f"{self.stop_type} - {self.label}"


class ELDLog(models.Model):
    """Daily ELD logs for compliance"""
    DUTY_STATUS_CHOICES = [
        ('off_duty', 'Off Duty'),
        ('sleeper', 'Sleeper Berth'),
        ('driving', 'Driving'),
        ('on_duty', 'On Duty (Not Driving)'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='eld_logs')
    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='eld_logs', null=True, blank=True)
    
    # Log details
    log_date = models.DateField()
    day_index = models.IntegerField()
    
    # Locations
    start_location = models.CharField(max_length=500)
    end_location = models.CharField(max_length=500)
    
    # Mileage
    total_miles = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Vehicle info
    truck_number = models.CharField(max_length=50)
    carrier_name = models.CharField(max_length=200)
    
    # Hours summary
    off_duty_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    sleeper_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    driving_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    on_duty_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    
    # Remarks
    remarks = models.TextField(blank=True)
    
    # Certification
    is_certified = models.BooleanField(default=False)
    certified_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'eld_logs'
        ordering = ['-log_date', 'day_index']
        unique_together = ['user', 'log_date', 'day_index']

    def __str__(self):
        return f"ELD Log - {self.user.get_full_name()} - {self.log_date}"


class DutyStatusEntry(models.Model):
    """Individual duty status entries within an ELD log"""
    DUTY_STATUS_CHOICES = [
        ('off_duty', 'Off Duty'),
        ('sleeper', 'Sleeper Berth'),
        ('driving', 'Driving'),
        ('on_duty', 'On Duty (Not Driving)'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    eld_log = models.ForeignKey(ELDLog, on_delete=models.CASCADE, related_name='duty_entries')
    
    duty_status = models.CharField(max_length=20, choices=DUTY_STATUS_CHOICES)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    duration_hours = models.DecimalField(max_digits=5, decimal_places=2)
    
    location = models.CharField(max_length=500, blank=True)
    notes = models.TextField(blank=True)
    
    sequence = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'duty_status_entries'
        ordering = ['eld_log', 'sequence']

    def __str__(self):
        return f"{self.duty_status} - {self.start_time} to {self.end_time}"


class UserSession(models.Model):
    """Track user login sessions"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions')
    
    session_token = models.CharField(max_length=255, unique=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    
    is_active = models.BooleanField(default=True)
    last_activity = models.DateTimeField(auto_now=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = 'user_sessions'
        ordering = ['-created_at']

    def __str__(self):
        return f"Session for {self.user.username} - {self.created_at}"

    def is_expired(self):
        return timezone.now() > self.expires_at
