class SensorData {
  final double waterLevelInMeters;
  final double rainfallRateInMmPerHour;
  final double windSpeedInKmPerHour;
  final double proximityToRiverInMeters;

  const SensorData({
    required this.waterLevelInMeters,
    required this.rainfallRateInMmPerHour,
    required this.windSpeedInKmPerHour,
    required this.proximityToRiverInMeters,
  });
}

class InferenceResult {
  final String severity;
  final double confidence; // 0.0 to 1.0
  final String summary;

  const InferenceResult({
    required this.severity,
    required this.confidence,
    required this.summary,
  });
}

class EdgeAIService {
  /// Evaluates local environmental telemetry through a local mathematical tree classifier.
  /// Mimics TensorFlow Lite micro-inference fully offline in microseconds.
  InferenceResult classifyDangerLevel(SensorData sensors) {
    // 1. Calculate danger risk weights
    // Water level is major risk factor for flash floods (Weight = 4.5)
    final double waterRisk = sensors.waterLevelInMeters * 4.5;
    
    // Rainfall rate is standard risk (Weight = 0.15)
    final double rainRisk = sensors.rainfallRateInMmPerHour * 0.15;
    
    // Wind speeds represent gale storm hazards (Weight = 0.08)
    final double windRisk = sensors.windSpeedInKmPerHour * 0.08;
    
    // Proximity to water flows increases flooding vulnerability
    final double proximityRisk = sensors.proximityToRiverInMeters < 150 ? 5.0 : 0.0;

    final double totalRiskScore = waterRisk + rainRisk + windRisk + proximityRisk;

    // 2. Classify Threat Level based on dynamic risk thresholds
    if (totalRiskScore >= 16.0 || sensors.waterLevelInMeters >= 3.0) {
      // Critical Flood/Storm Warning
      final double confidence = (0.88 + (totalRiskScore * 0.005)).clamp(0.0, 0.99);
      
      String diagnostic = 'CRITICAL: Severe Hazard Detected. ';
      if (sensors.waterLevelInMeters >= 3.0) {
        diagnostic += 'Extreme water level (${sensors.waterLevelInMeters}m) exceeds safe limit.';
      } else {
        diagnostic += 'Combined telemetry points to imminent flash flood risk.';
      }

      return InferenceResult(
        severity: 'Critical',
        confidence: confidence,
        summary: diagnostic,
      );
    } else if (totalRiskScore >= 8.0 || sensors.waterLevelInMeters >= 1.5 || sensors.rainfallRateInMmPerHour >= 30.0) {
      // Moderate Alert Warning
      final double confidence = (0.80 + (totalRiskScore * 0.01)).clamp(0.0, 0.95);
      
      String diagnostic = 'WARNING: Rising Danger Signs. ';
      if (sensors.waterLevelInMeters >= 1.5) {
        diagnostic += 'Water level (${sensors.waterLevelInMeters}m) is rising.';
      } else {
        diagnostic += 'Heavy precipitation detected (${sensors.rainfallRateInMmPerHour}mm/h).';
      }

      return InferenceResult(
        severity: 'Warning',
        confidence: confidence,
        summary: diagnostic,
      );
    } else {
      // Safe / Informational
      final double confidence = (0.75 + (totalRiskScore * 0.02)).clamp(0.0, 0.90);
      return InferenceResult(
        severity: 'Informational',
        confidence: confidence,
        summary: 'INFORMATIONAL: Environmental metrics are within normal baseline tolerances. Monitor for changes.',
      );
    }
  }
}
