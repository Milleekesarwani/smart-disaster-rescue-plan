import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/alert_provider.dart';
import '../providers/routing_provider.dart';

class ReportScreen extends StatefulWidget {
  const ReportScreen({Key? key}) : super(key: key);

  @override
  State<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends State<ReportScreen> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _descriptionController = TextEditingController();
  
  String _dangerType = 'Flood';
  String _description = '';
  String _severity = 'Warning'; // 'Critical', 'Warning', 'Informational'
  bool _isSubmitting = false;

  // Mock static coordinates for civilian location
  final double _mockLat = 37.7749;
  final double _mockLng = -122.4194;

  @override
  void dispose() {
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _submitReport() async {
    if (_formKey.currentState!.validate()) {
      _formKey.currentState!.save();
      _description = _descriptionController.text.trim();

      setState(() {
        _isSubmitting = true;
      });

      try {
        final alertProvider = Provider.of<AlertProvider>(context, listen: false);
        final routingProvider = Provider.of<RoutingProvider>(context, listen: false);
        
        await alertProvider.submitReport(
          dangerType: _dangerType,
          description: _description,
          severity: _severity,
          latitude: _mockLat,
          longitude: _mockLng,
          isOffline: routingProvider.isAirplaneMode,
        );

        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Row(
                children: [
                  const Icon(Icons.check_circle, color: Colors.greenAccent),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      routingProvider.isAirplaneMode
                          ? 'Device Offline. Dispatched via emergency SMS payload!'
                          : 'Report submitted successfully!',
                    ),
                  ),
                ],
              ),
              backgroundColor: const Color(0xFF1E293B),
              behavior: SnackBarBehavior.floating,
            ),
          );
          Navigator.pop(context);
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Failed to submit report: $e'),
              backgroundColor: Colors.redAccent,
            ),
          );
        }
      } finally {
        if (mounted) {
          setState(() {
            _isSubmitting = false;
          });
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final alertProvider = Provider.of<AlertProvider>(context);
    final routingProvider = Provider.of<RoutingProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Submit Report'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Airplane Mode SMS Fallback Indicator Banner
              if (routingProvider.isAirplaneMode) ...[
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.orangeAccent.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.orangeAccent.withOpacity(0.4)),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.airplanemode_active, color: Colors.orangeAccent),
                      SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'SMS Fallback Active: System is operating offline. Reports will be serialized, compressed, and queued for SMS transmission.',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.orangeAccent,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],

              // Emergency Warning Header
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.redAccent.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.redAccent.withOpacity(0.3)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.report_problem, color: Colors.redAccent),
                    SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Your report goes directly to the Command Center and helps coordinate rescue teams.',
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.redAccent,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Edge AI Local Diagnostics Console Card
              Card(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: const Color(0xFF38BDF8).withOpacity(0.4), width: 1),
                ),
                color: const Color(0xFF1E293B),
                elevation: 0,
                child: Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.psychology, color: Color(0xFF38BDF8)),
                          SizedBox(width: 8),
                          Text(
                            'Offline Edge AI Diagnostics',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      
                      // Water Level Slider
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Water Level Sensor', style: TextStyle(fontSize: 12, color: Colors.white70)),
                          Text('${alertProvider.waterLevel.toStringAsFixed(1)} m', style: const TextStyle(fontSize: 12, color: Color(0xFF38BDF8), fontWeight: FontWeight.bold)),
                        ],
                      ),
                      Slider(
                        value: alertProvider.waterLevel,
                        min: 0.0,
                        max: 5.0,
                        activeColor: const Color(0xFF38BDF8),
                        onChanged: (val) {
                          alertProvider.updateSensorData(
                            val,
                            alertProvider.rainfallRate,
                            alertProvider.windSpeed,
                            alertProvider.proximityToRiver,
                          );
                        },
                      ),

                      // Rainfall Rate Slider
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Rainfall Rate Gauge', style: TextStyle(fontSize: 12, color: Colors.white70)),
                          Text('${alertProvider.rainfallRate.toStringAsFixed(0)} mm/h', style: const TextStyle(fontSize: 12, color: Color(0xFF38BDF8), fontWeight: FontWeight.bold)),
                        ],
                      ),
                      Slider(
                        value: alertProvider.rainfallRate,
                        min: 0.0,
                        max: 100.0,
                        activeColor: const Color(0xFF38BDF8),
                        onChanged: (val) {
                          alertProvider.updateSensorData(
                            alertProvider.waterLevel,
                            val,
                            alertProvider.windSpeed,
                            alertProvider.proximityToRiver,
                          );
                        },
                      ),

                      // Proximity to River Slider
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('River Buffer Distance', style: TextStyle(fontSize: 12, color: Colors.white70)),
                          Text('${alertProvider.proximityToRiver.toStringAsFixed(0)} m', style: const TextStyle(fontSize: 12, color: Color(0xFF38BDF8), fontWeight: FontWeight.bold)),
                        ],
                      ),
                      Slider(
                        value: alertProvider.proximityToRiver,
                        min: 10.0,
                        max: 500.0,
                        activeColor: const Color(0xFF38BDF8),
                        onChanged: (val) {
                          alertProvider.updateSensorData(
                            alertProvider.waterLevel,
                            alertProvider.rainfallRate,
                            alertProvider.windSpeed,
                            val,
                          );
                        },
                      ),

                      const SizedBox(height: 8),
                      
                      // Trigger Inference Button
                      SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          onPressed: () async {
                            await alertProvider.runLocalInference();
                            final result = alertProvider.lastInferenceResult;
                            if (result != null) {
                              setState(() {
                                _severity = result.severity;
                                _descriptionController.text = result.summary;
                                _description = result.summary;
                                if (alertProvider.waterLevel >= 2.0 || alertProvider.rainfallRate >= 40) {
                                  _dangerType = 'Flood';
                                } else {
                                  _dangerType = 'Other';
                                }
                              });
                            }
                          },
                          icon: const Icon(Icons.analytics_outlined),
                          label: const Text('Execute Offline ML Diagnostic'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFF38BDF8),
                            side: const BorderSide(color: Color(0xFF38BDF8)),
                          ),
                        ),
                      ),

                      // Inference Output Verdict Display
                      if (alertProvider.lastInferenceResult != null) ...[
                        const Divider(color: Colors.white12, height: 24),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0F172A),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    'AI Verdict: ${alertProvider.lastInferenceResult!.severity.toUpperCase()}',
                                    style: TextStyle(
                                      color: alertProvider.lastInferenceResult!.severity == 'Critical'
                                          ? const Color(0xFFEF4444)
                                          : (alertProvider.lastInferenceResult!.severity == 'Warning'
                                              ? const Color(0xFFF59E0B)
                                              : const Color(0xFF0EA5E9)),
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12,
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: Colors.greenAccent.withOpacity(0.15),
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: Text(
                                      'CONFIDENCE: ${(alertProvider.lastInferenceResult!.confidence * 100).toStringAsFixed(1)}%',
                                      style: const TextStyle(color: Colors.greenAccent, fontSize: 9, fontWeight: FontWeight.bold),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text(
                                alertProvider.lastInferenceResult!.summary,
                                style: const TextStyle(fontSize: 11, color: Colors.white70),
                              ),
                              const SizedBox(height: 6),
                              const Text(
                                '✓ Threat profile applied to form parameters.',
                                style: TextStyle(fontSize: 10, color: Colors.greenAccent, fontStyle: FontStyle.italic),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),

              // Danger Type Dropdown
              DropdownButtonFormField<String>(
                value: _dangerType,
                decoration: const InputDecoration(
                  labelText: 'Type of Danger',
                  prefixIcon: Icon(Icons.category_outlined),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.all(Radius.circular(12)),
                  ),
                ),
                items: ['Flood', 'Fire', 'Medical', 'Trapped', 'Other']
                    .map((type) => DropdownMenuItem(value: type, child: Text(type)))
                    .toList(),
                onChanged: (value) {
                  setState(() {
                    _dangerType = value!;
                  });
                },
              ),
              const SizedBox(height: 16),

              // Severity Level Picker
              const Text(
                'Severity Level',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.white70),
              ),
              const SizedBox(height: 8),
              Row(
                children: ['Informational', 'Warning', 'Critical'].map((level) {
                  final isSelected = _severity == level;
                  Color levelColor;
                  switch (level) {
                    case 'Critical':
                      levelColor = const Color(0xFFEF4444);
                      break;
                    case 'Warning':
                      levelColor = const Color(0xFFF59E0B);
                      break;
                    default:
                      levelColor = const Color(0xFF0EA5E9);
                  }

                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4.0),
                      child: InkWell(
                        onTap: () {
                          setState(() {
                            _severity = level;
                          });
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(
                            color: isSelected ? levelColor.withOpacity(0.2) : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: isSelected ? levelColor : Colors.white24,
                              width: isSelected ? 2 : 1,
                            ),
                          ),
                          child: Center(
                            child: Text(
                              level,
                              style: TextStyle(
                                color: isSelected ? levelColor : Colors.white70,
                                fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 20),

              // Description Text Area
              TextFormField(
                controller: _descriptionController,
                decoration: const InputDecoration(
                  labelText: 'Description',
                  alignLabelWithHint: true,
                  hintText: 'Describe the hazard, number of people affected, or immediate assistance needed...',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.all(Radius.circular(12)),
                  ),
                ),
                maxLines: 4,
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter a description';
                  }
                  return null;
                },
                onSaved: (value) {
                  _description = value!.trim();
                },
              ),
              const SizedBox(height: 16),

              // GPS / Location Info Card
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFF1E293B),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.location_searching, color: Color(0xFF38BDF8)),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'GPS Location (Mocked)',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF38BDF8),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Lat: $_mockLat, Lng: $_mockLng',
                            style: const TextStyle(
                              fontFamily: 'monospace',
                              fontSize: 12,
                              color: Colors.white70,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 28),

              // Submit Button
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isSubmitting ? null : _submitReport,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  child: _isSubmitting
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.5,
                            valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF0F172A)),
                          ),
                        )
                      : Text(
                          routingProvider.isAirplaneMode
                              ? 'Serialize & Broadcast SOS via SMS'
                              : 'Submit to Command Center',
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
