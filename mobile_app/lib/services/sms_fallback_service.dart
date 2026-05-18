import '../models/disaster_alert.dart';

class SMSFallbackService {
  String? _lastSentPayload;

  String? get lastSentPayload => _lastSentPayload;

  /// Serializes and packages an emergency report into a highly compressed, 
  /// standard SMS-compatible text format suitable for off-grid gateways.
  String packageSOS(DisasterAlert report) {
    final lat = report.coordinates != null ? report.coordinates![1].toStringAsFixed(4) : '0.0000';
    final lng = report.coordinates != null ? report.coordinates![0].toStringAsFixed(4) : '0.0000';
    
    // Replace pipe characters in description to prevent parsing issues
    final cleanDesc = report.description.replaceAll('|', ' ').trim();
    final cleanTitle = report.title.replaceAll('|', ' ').trim();

    // Compact Format: SDRP_SOS:<id>|<lat>|<lng>|<type>|<severity>|<title>|<desc>
    return 'SDRP_SOS:${report.id}|$lat|$lng|${report.type}|${report.severity}|$cleanTitle|$cleanDesc';
  }

  /// Simulates cellular transmission of the emergency SMS packet to the command center
  bool dispatchEmergencySMS(String payload) {
    _lastSentPayload = payload;

    // In a real device, this would call standard platform channels to run:
    // Android: SmsManager.getDefault().sendTextMessage(...)
    // iOS: MFMessageComposeViewController
    
    print('⚠️ [OFFLINE CARRIER BROADCAST] ⚠️');
    print('Destination Gate: +1-800-555-SDRP');
    print('Payload Byte-Size: ${payload.length} chars (Standard SMS Limit: 160)');
    print('Compressed Content: "$payload"');
    print('Transmission Telemetry: SUCCESS (Simulated Cellular Fallback Link)');
    
    return true;
  }
}
