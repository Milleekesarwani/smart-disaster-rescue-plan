import 'package:flutter/foundation.dart';
import '../models/disaster_alert.dart';
import '../services/edge_ai_service.dart';
import '../services/sms_fallback_service.dart';

class AlertProvider with ChangeNotifier {
  final EdgeAIService _edgeAIService = EdgeAIService();
  final SMSFallbackService _smsFallbackService = SMSFallbackService();

  final List<DisasterAlert> _alerts = [
    const DisasterAlert(
      id: '1',
      title: 'Flood Warning',
      description: 'Water levels rising rapidly due to heavy torrential rain. Evacuate low-lying areas.',
      type: 'Flood',
      severity: 'Critical',
      locationName: 'Sector 4, Main Street',
      timeAgo: 'Just now',
      coordinates: [-122.41, 37.77],
    ),
    const DisasterAlert(
      id: '2',
      title: 'Evacuation Center Open',
      description: 'Emergency shelters equipped with food, water, and first aid supplies are open for public.',
      type: 'Other',
      severity: 'Informational',
      locationName: 'Community Hall, 2 miles away',
      timeAgo: '10 mins ago',
      coordinates: [-122.42, 37.78],
    ),
  ];

  // Sliding sensor states
  double _waterLevel = 1.0;
  double _rainfallRate = 20.0;
  double _windSpeed = 35.0;
  double _proximityToRiver = 200.0;
  
  InferenceResult? _lastInferenceResult;
  String? _lastSentSms;

  List<DisasterAlert> get alerts => List.unmodifiable(_alerts);

  double get waterLevel => _waterLevel;
  double get rainfallRate => _rainfallRate;
  double get windSpeed => _windSpeed;
  double get proximityToRiver => _proximityToRiver;
  InferenceResult? get lastInferenceResult => _lastInferenceResult;
  String? get lastSentSms => _lastSentSms;

  void updateSensorData(double water, double rain, double wind, double proximity) {
    _waterLevel = water;
    _rainfallRate = rain;
    _windSpeed = wind;
    _proximityToRiver = proximity;
    notifyListeners();
  }

  /// Runs the pure-Dart offline Edge AI inference diagnostics
  Future<void> runLocalInference() async {
    final sensors = SensorData(
      waterLevelInMeters: _waterLevel,
      rainfallRateInMmPerHour: _rainfallRate,
      windSpeedInKmPerHour: _windSpeed,
      proximityToRiverInMeters: _proximityToRiver,
    );

    // Minor delay to simulate neural calculation clocks
    await Future.delayed(const Duration(milliseconds: 150));

    _lastInferenceResult = _edgeAIService.classifyDangerLevel(sensors);
    notifyListeners();
  }

  /// Submits a new user report to the system, automatically utilizing SMS fallback if offline
  Future<void> submitReport({
    required String dangerType,
    required String description,
    required String severity,
    double? latitude,
    double? longitude,
    bool isOffline = false,
  }) async {
    // Simulate latency
    await Future.delayed(const Duration(milliseconds: 500));

    final newAlert = DisasterAlert(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      title: '$dangerType Reported' + (isOffline ? ' [SMS SENT]' : ''),
      description: description,
      type: dangerType,
      severity: severity,
      locationName: isOffline ? 'SMS Telemetry Gateway' : 'Reported Location',
      timeAgo: 'Just now',
      coordinates: (latitude != null && longitude != null) ? [longitude, latitude] : [-122.4194, 37.7749],
    );

    if (isOffline) {
      // Package and dispatch via SMS Fallback pipeline
      final smsPayload = _smsFallbackService.packageSOS(newAlert);
      _smsFallbackService.dispatchEmergencySMS(smsPayload);
      _lastSentSms = smsPayload;
    }

    // Insert alert locally so the civilian has dynamic feed updates immediately
    _alerts.insert(0, newAlert);
    notifyListeners();
  }
}
