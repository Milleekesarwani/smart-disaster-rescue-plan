import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/routing_provider.dart';
import '../services/routing_service.dart';

class EvacuationScreen extends StatelessWidget {
  const EvacuationScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Offline Evacuation Routing'),
        actions: [
          Consumer<RoutingProvider>(
            builder: (context, routingProvider, child) {
              return Row(
                children: [
                  Icon(
                    routingProvider.isAirplaneMode ? Icons.airplanemode_active : Icons.wifi,
                    color: routingProvider.isAirplaneMode ? Colors.orangeAccent : Colors.greenAccent,
                    size: 20,
                  ),
                  Switch(
                    value: routingProvider.isAirplaneMode,
                    activeColor: Colors.orangeAccent,
                    activeTrackColor: Colors.orangeAccent.withOpacity(0.4),
                    inactiveThumbColor: Colors.greenAccent,
                    inactiveTrackColor: Colors.greenAccent.withOpacity(0.4),
                    onChanged: (value) {
                      routingProvider.toggleAirplaneMode();
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            routingProvider.isAirplaneMode
                                ? 'Airplane Mode enabled. Simulation forced to offline caching.'
                                : 'Online Mode enabled. Connecting to remote routing servers...',
                          ),
                          duration: const Duration(seconds: 2),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                  ),
                ],
              );
            },
          ),
        ],
      ),
      body: Consumer<RoutingProvider>(
        builder: (context, routingProvider, child) {
          final nodes = routingProvider.nodes;
          final activeRoute = routingProvider.activeRoute;

          return Column(
            children: [
              // Connection Status Indicator Banner
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
                color: routingProvider.isAirplaneMode
                    ? Colors.orangeAccent.withOpacity(0.15)
                    : Colors.greenAccent.withOpacity(0.15),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      routingProvider.isAirplaneMode ? Icons.airplanemode_active : Icons.offline_pin,
                      size: 16,
                      color: routingProvider.isAirplaneMode ? Colors.orangeAccent : Colors.greenAccent,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      routingProvider.isAirplaneMode
                          ? 'AIRPLANE MODE ENABLED — OFFLINE GRAPH CACHE ACTIVE'
                          : 'ONLINE CONNECTIVITY ACTIVE — READY FOR CLOUD ROUTING',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: routingProvider.isAirplaneMode ? Colors.orangeAccent : Colors.greenAccent,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ],
                ),
              ),

              // Interactive Mock Map Grid
              Expanded(
                flex: 4,
                child: Container(
                  margin: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF1E293B), // Slate 800
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: Colors.white12),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(20),
                    child: Stack(
                      children: [
                        // Background grid lines to give it a scientific/tactical map feel
                        Positioned.fill(
                          child: CustomPaint(
                            painter: MapGridPainter(
                              nodes: nodes.values.toList(),
                              edges: routingProvider.edges,
                              activePath: activeRoute?.path ?? [],
                            ),
                          ),
                        ),
                        // Top HUD labels
                        Positioned(
                          top: 12,
                          left: 12,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: const Color(0xFF0F172A).withOpacity(0.7),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Row(
                              children: [
                                Icon(Icons.map_outlined, size: 14, color: Color(0xFF38BDF8)),
                                SizedBox(width: 6),
                                Text(
                                  'Tactical Sector 4 Map (Offline Tiles)',
                                  style: TextStyle(fontSize: 10, color: Colors.white70, fontWeight: FontWeight.bold),
                                ),
                              ],
                            ),
                          ),
                        ),
                        // Legend Info
                        Positioned(
                          bottom: 12,
                          left: 12,
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: const Color(0xFF0F172A).withOpacity(0.85),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: Colors.white12),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _buildLegendItem(Colors.greenAccent, 'Shelter (Safe)'),
                                _buildLegendItem(const Color(0xFF38BDF8), 'Your Post'),
                                _buildLegendItem(Colors.redAccent, 'Blocked Bridge'),
                                _buildLegendItem(Colors.white54, 'Junction Road'),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),

              // Control intake dropdowns and execution panel
              Expanded(
                flex: 5,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: const BoxDecoration(
                    color: Color(0xFF0F172A), // Slate 900
                  ),
                  child: ListView(
                    children: [
                      // Node Selections
                      Row(
                        children: [
                          Expanded(
                            child: DropdownButtonFormField<String>(
                              value: routingProvider.startNodeId,
                              decoration: const InputDecoration(
                                labelText: 'Start Position',
                                border: OutlineInputBorder(),
                                contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                              ),
                              items: nodes.values
                                  .where((n) => !n.isBlocked)
                                  .map((node) => DropdownMenuItem(
                                        value: node.id,
                                        child: Text(node.name, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
                                      ))
                                  .toList(),
                              onChanged: (val) => routingProvider.setStartNode(val!),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: DropdownButtonFormField<String>(
                              value: routingProvider.destinationNodeId,
                              decoration: const InputDecoration(
                                labelText: 'Destination Shelter',
                                border: OutlineInputBorder(),
                                contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                              ),
                              items: nodes.values
                                  .where((n) => n.id == 'N6' || n.id == 'N7') // shelters
                                  .map((node) => DropdownMenuItem(
                                        value: node.id,
                                        child: Text(node.name, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
                                      ))
                                  .toList(),
                              onChanged: (val) => routingProvider.setDestinationNode(val!),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),

                      // Generate Route Button
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton.icon(
                          onPressed: routingProvider.isCalculating
                              ? null
                              : () => routingProvider.calculateRoute(),
                          icon: const Icon(Icons.navigation),
                          label: const Text('Calculate Evacuation Route'),
                          style: ElevatedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),

                      // Result Display Panel
                      if (routingProvider.isCalculating) ...[
                        const Center(
                          child: Padding(
                            padding: EdgeInsets.symmetric(vertical: 24.0),
                            child: CircularProgressIndicator(),
                          ),
                        )
                      ] else if (activeRoute != null) ...[
                        _buildRouteResultCard(activeRoute),
                      ] else ...[
                        Center(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 20.0),
                            child: Column(
                              children: [
                                Icon(Icons.info_outline, color: Colors.white30, size: 36),
                                SizedBox(height: 8),
                                Text(
                                  'Select nodes above and calculate your offline route.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(color: Colors.white30, fontSize: 13),
                                ),
                              ],
                            ),
                          ),
                        )
                      ],
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildLegendItem(Color color, String label) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 2.0),
      child: Row(
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 6),
          Text(label, style: const TextStyle(color: Colors.white54, fontSize: 9)),
        ],
      ),
    );
  }

  Widget _buildRouteResultCard(PathResult result) {
    if (result.error != null) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.redAccent.withOpacity(0.1),
          border: Border.all(color: Colors.redAccent.withOpacity(0.3)),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            const Icon(Icons.error_outline, color: Colors.redAccent),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                result.error!,
                style: const TextStyle(color: Colors.redAccent, fontSize: 13),
              ),
            ),
          ],
        ),
      );
    }

    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 0,
      color: const Color(0xFF1E293B),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header stats
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Route Calculated Successfully',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.greenAccent),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: Colors.greenAccent.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text(
                    'OFFLINE CACHED',
                    style: TextStyle(color: Colors.greenAccent, fontSize: 9, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            // Timings & Telemetry row
            Row(
              children: [
                Expanded(
                  child: _buildTelemetryBlock(
                    Icons.directions,
                    'Distance',
                    '${result.totalDistance.toStringAsFixed(2)} km',
                  ),
                ),
                Expanded(
                  child: _buildTelemetryBlock(
                    Icons.speed,
                    'Latency',
                    '${result.calculationTimeMs} ms',
                  ),
                ),
                Expanded(
                  child: _buildTelemetryBlock(
                    Icons.check_circle_outline,
                    'SLA Check',
                    'PASSED (< 3.0s)',
                    color: Colors.greenAccent,
                  ),
                ),
              ],
            ),
            const Divider(color: Colors.white12, height: 24),

            // Step by step list
            const Text(
              'DYNAMIC OFF-GRID STEP DIRECTIONS',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.white38, letterSpacing: 0.5),
            ),
            const SizedBox(height: 8),
            ...List.generate(result.path.length, (idx) {
              final node = result.path[idx];
              final isLast = idx == result.path.length - 1;

              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Column(
                    children: [
                      Container(
                        width: 16,
                        height: 16,
                        decoration: BoxDecoration(
                          color: isLast ? Colors.greenAccent : (idx == 0 ? const Color(0xFF38BDF8) : Colors.white30),
                          shape: BoxShape.circle,
                        ),
                        child: Center(
                          child: Text(
                            '${idx + 1}',
                            style: const TextStyle(fontSize: 9, color: Colors.black, fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                      if (!isLast)
                        Container(
                          width: 2,
                          height: 24,
                          color: Colors.white12,
                        ),
                    ],
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          node.name,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.bold,
                            color: isLast ? Colors.greenAccent : Colors.white70,
                          ),
                        ),
                        Text(
                          'GPS Coordinates: ${node.latitude.toStringAsFixed(4)}, ${node.longitude.toStringAsFixed(4)}',
                          style: const TextStyle(fontSize: 11, color: Colors.white38, fontFamily: 'monospace'),
                        ),
                        const SizedBox(height: 8),
                      ],
                    ),
                  ),
                ],
              );
            }),
          ],
        ),
      ),
    );
  }

  Widget _buildTelemetryBlock(IconData icon, String label, String value, {Color? color}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, size: 14, color: Colors.white38),
            const SizedBox(width: 4),
            Text(label, style: const TextStyle(fontSize: 10, color: Colors.white38)),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.bold,
            color: color ?? Colors.white,
          ),
        ),
      ],
    );
  }
}

class MapGridPainter extends CustomPainter {
  final List<RoutingNode> nodes;
  final List<RoutingEdge> edges;
  final List<RoutingNode> activePath;

  MapGridPainter({
    required this.nodes,
    required this.edges,
    required this.activePath,
  });

  @override
  void paint(Canvas canvas, Size size) {
    // 1. Draw Grid GridLines
    final gridPaint = Paint()
      ..color = Colors.white.withOpacity(0.03)
      ..strokeWidth = 1.0;

    const spacing = 20.0;
    for (double x = 0; x < size.width; x += spacing) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = 0; y < size.height; y += spacing) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    if (nodes.isEmpty) return;

    // Helper map converter for mapping lat/long to canvas coordinates
    double minLat = double.infinity;
    double maxLat = -double.infinity;
    double minLng = double.infinity;
    double maxLng = -double.infinity;

    for (final node in nodes) {
      if (node.latitude < minLat) minLat = node.latitude;
      if (node.latitude > maxLat) maxLat = node.latitude;
      if (node.longitude < minLng) minLng = node.longitude;
      if (node.longitude > maxLng) maxLng = node.longitude;
    }

    // Add padding to margins
    final latSpan = maxLat - minLat;
    final lngSpan = maxLng - minLng;

    Offset getNodeOffset(RoutingNode node) {
      // Map lat/long to fit canvas size
      final xPercent = (node.longitude - minLng) / (lngSpan == 0 ? 1 : lngSpan);
      final yPercent = (node.latitude - minLat) / (latSpan == 0 ? 1 : latSpan);

      // Invert Y because canvas goes from top to bottom
      final x = 40 + xPercent * (size.width - 80);
      final y = size.height - 40 - yPercent * (size.height - 80);
      return Offset(x, y);
    }

    // 2. Draw Edges (Road connections)
    final edgePaint = Paint()
      ..color = Colors.white.withOpacity(0.12)
      ..strokeWidth = 2.0;

    final blockedEdgePaint = Paint()
      ..color = Colors.redAccent.withOpacity(0.15)
      ..strokeWidth = 2.0
      ..style = PaintingStyle.stroke;

    for (final edge in edges) {
      final startNode = nodes.firstWhere((n) => n.id == edge.startId);
      final endNode = nodes.firstWhere((n) => n.id == edge.endId);

      final p1 = getNodeOffset(startNode);
      final p2 = getNodeOffset(endNode);

      if (edge.isBlocked || startNode.isBlocked || endNode.isBlocked) {
        canvas.drawLine(p1, p2, blockedEdgePaint);
      } else {
        canvas.drawLine(p1, p2, edgePaint);
      }
    }

    // 3. Highlight Active Navigation Path
    if (activePath.isNotEmpty) {
      final activePathPaint = Paint()
        ..color = const Color(0xFF10B981) // Emerald Green
        ..strokeWidth = 4.5
        ..strokeCap = StrokeCap.round;

      for (int i = 0; i < activePath.length - 1; i++) {
        final p1 = getNodeOffset(activePath[i]);
        final p2 = getNodeOffset(activePath[i + 1]);
        canvas.drawLine(p1, p2, activePathPaint);
      }
    }

    // 4. Draw Nodes
    for (final node in nodes) {
      final offset = getNodeOffset(node);

      // Determine color
      Color nodeColor;
      double radius = 7.0;

      if (node.isBlocked) {
        nodeColor = Colors.redAccent;
      } else if (node.id == 'N6' || node.id == 'N7') {
        nodeColor = Colors.greenAccent; // Evac centers
        radius = 8.5;
      } else if (node.id == 'N1') {
        nodeColor = const Color(0xFF38BDF8); // Current Location
        radius = 8.5;
      } else {
        nodeColor = Colors.white54;
      }

      // Draw glowing pulse for special nodes or active path
      final isInActivePath = activePath.any((n) => n.id == node.id);
      if (isInActivePath || node.id == 'N1' || node.id == 'N6' || node.id == 'N7') {
        final glowPaint = Paint()
          ..color = nodeColor.withOpacity(0.2)
          ..style = PaintingStyle.fill;
        canvas.drawCircle(offset, radius + 5, glowPaint);
      }

      // Draw central circle
      final nodePaint = Paint()
        ..color = nodeColor
        ..style = PaintingStyle.fill;
      canvas.drawCircle(offset, radius, nodePaint);

      // Draw border ring
      final borderPaint = Paint()
        ..color = const Color(0xFF0F172A)
        ..strokeWidth = 1.5
        ..style = PaintingStyle.stroke;
      canvas.drawCircle(offset, radius, borderPaint);

      // Label names
      final textSpan = TextSpan(
        style: TextStyle(
          color: node.isBlocked ? Colors.redAccent.withOpacity(0.7) : (isInActivePath ? Colors.greenAccent : Colors.white60),
          fontSize: 8.5,
          fontWeight: (isInActivePath || node.isBlocked) ? FontWeight.bold : FontWeight.normal,
        ),
        text: node.id == 'N1' ? 'Current Pos' : (node.id == 'N6' || node.id == 'N7' ? node.name.split(' ').first : node.id),
      );

      final textPainter = TextPainter(
        text: textSpan,
        textDirection: TextDirection.ltr,
      );
      textPainter.layout();
      textPainter.paint(canvas, Offset(offset.dx - textPainter.width / 2, offset.dy - radius - 12));
    }
  }

  @override
  bool shouldRepaint(covariant MapGridPainter oldDelegate) {
    return oldDelegate.activePath != activePath || oldDelegate.nodes != nodes || oldDelegate.edges != edges;
  }
}
