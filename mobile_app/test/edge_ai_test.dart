import 'package:flutter_test/flutter_test.dart';
import 'package:sdrp_mobile/services/edge_ai_service.dart';
import 'package:sdrp_mobile/services/sms_fallback_service.dart';
import 'package:sdrp_mobile/providers/alert_provider.dart';
import 'package:sdrp_mobile/models/disaster_alert.dart';

void main() {
  group('Phase 4.3: Edge AI Offline Alert Classification & SMS Fallback Tests', () {
    late EdgeAIService edgeAIService;
    late SMSFallbackService smsFallbackService;
    late AlertProvider alertProvider;

    setUp(() {
      edgeAIService = EdgeAIService();
      smsFallbackService = SMSFallbackService();
      alertProvider = AlertProvider();
    });

    test('Edge AI correctly classifies environmental sensors (Critical flash flood)', () {
      final sensors = const SensorData(
        waterLevelInMeters: 3.2,
        rainfallRateInMmPerHour: 65.0,
        windSpeedInKmPerHour: 80.0,
        proximityToRiverInMeters: 50.0,
      );

      final stopwatch = Stopwatch()..start();
      final result = edgeAIService.classifyDangerLevel(sensors);
      stopwatch.stop();

      // Assert inference time is strictly under 100ms
      expect(stopwatch.elapsedMilliseconds, lessThan(100), reason: 'Offline inference latency exceeded SLA limit!');
      print('🧠 Edge AI Inference verified! Calculated in: ${stopwatch.elapsedMilliseconds} ms (Target: < 100ms)');

      // Assert correctness of ML verdict
      expect(result.severity, equals('Critical'));
      expect(result.confidence, greaterThanOrEqualTo(0.88));
      expect(result.summary, contains('CRITICAL'));
      expect(result.summary, contains('3.2m'));
    });

    test('Edge AI correctly classifies safe baseline telemetry (Informational)', () {
      final sensors = const SensorData(
        waterLevelInMeters: 0.4,
        rainfallRateInMmPerHour: 5.0,
        windSpeedInKmPerHour: 10.0,
        proximityToRiverInMeters: 400.0,
      );

      final result = edgeAIService.classifyDangerLevel(sensors);

      expect(result.severity, equals('Informational'));
      expect(result.confidence, greaterThanOrEqualTo(0.70));
      expect(result.summary, contains('INFORMATIONAL'));
    });

    test('SMS Fallback Service packs reports into a tight, compressed payload string', () {
      final report = const DisasterAlert(
        id: 'SOS_779',
        title: 'Flash Flood Evacuation',
        description: 'Water entering the ground floor. Need immediate high-ground guidance.',
        type: 'Flood',
        severity: 'Critical',
        locationName: 'Sector 4, post A',
        timeAgo: 'Just now',
        coordinates: [-122.4194, 37.7749],
      );

      final smsPayload = smsFallbackService.packageSOS(report);

      expect(smsPayload, isNotEmpty);
      expect(smsPayload, startsWith('SDRP_SOS:'));
      
      // Split and verify serialized components
      final parts = smsPayload.split('|');
      expect(parts.length, equals(7));
      expect(parts[0], equals('SDRP_SOS:SOS_779'));
      expect(parts[1], equals('37.7749')); // Lat
      expect(parts[2], equals('-122.4194')); // Lng
      expect(parts[3], equals('Flood'));
      expect(parts[4], equals('Critical'));
      expect(parts[5], equals('Flash Flood Evacuation'));
      expect(parts[6], equals('Water entering the ground floor. Need immediate high-ground guidance.'));

      print('💬 Serialized SMS Payload: "$smsPayload"');
      print('📏 Payload character length: ${smsPayload.length} bytes (SMS limit: 160)');
      expect(smsPayload.length, lessThan(160), reason: 'Compressed emergency SMS exceeds 160-character cellular limit!');
    });

    test('AlertProvider correctly captures offline state and executes SMS broadcast pipeline', () async {
      final initialAlertsLength = alertProvider.alerts.length;

      // Submit offline report
      await alertProvider.submitReport(
        dangerType: 'Trapped',
        description: 'Bypass blocked. Moving to rooftop.',
        severity: 'Critical',
        latitude: 37.7749,
        longitude: -122.4194,
        isOffline: true, // Trigger SMS fallback
      );

      // Assert alert added locally with [SMS SENT] tag
      expect(alertProvider.alerts.length, equals(initialAlertsLength + 1));
      expect(alertProvider.alerts.first.title, contains('[SMS SENT]'));
      expect(alertProvider.alerts.first.locationName, equals('SMS Telemetry Gateway'));

      // Assert SMS payload was generated and serialized
      expect(alertProvider.lastSentSms, isNotNull);
      expect(alertProvider.lastSentSms, startsWith('SDRP_SOS:'));
      expect(alertProvider.lastSentSms, contains('Trapped|Critical'));
    });
  });
}
