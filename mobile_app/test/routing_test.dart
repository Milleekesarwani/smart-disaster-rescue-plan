import 'package:flutter_test/flutter_test.dart';
import 'package:sdrp_mobile/services/routing_service.dart';
import 'package:sdrp_mobile/providers/routing_provider.dart';

void main() {
  group('Phase 4.2: Offline Maps & Route Generation Pathfinding Tests', () {
    late RoutingService routingService;
    late RoutingProvider routingProvider;

    setUp(() {
      routingService = RoutingService();
      routingProvider = RoutingProvider();
    });

    test('Dijkstra pathfinder correctly loads local graph data', () {
      final nodes = routingService.nodes;
      final edges = routingService.edges;

      expect(nodes.length, equals(7));
      expect(edges.length, equals(9));

      // Assert special locations exist
      expect(nodes.containsKey('N1'), isTrue); // Start pos
      expect(nodes.containsKey('N6'), isTrue); // Safe Haven Shelter
      expect(nodes.containsKey('N7'), isTrue); // Community High School Shelter
      expect(nodes['N2']!.isBlocked, isTrue);  // Flooded Bridge
    });

    test('Airplane Mode offline simulation works and provider captures status', () {
      expect(routingProvider.isAirplaneMode, isTrue); // Default to true
      routingProvider.toggleAirplaneMode();
      expect(routingProvider.isAirplaneMode, isFalse);
    });

    test('Assert Dijkstra pathfinder generates a valid offline route under 3 seconds (PRD SLA Test)', () {
      // 1. Establish start and destination
      const String startId = 'N1'; // Sector 4 Civilian Post
      const String endId = 'N6';   // Safe Haven Shelter

      // 2. Start telemetry stopwatch to assert sub-3-seconds execution
      final stopwatch = Stopwatch()..start();

      // 3. Compute path using local Dijkstra
      final result = routingService.findShortestPath(startId, endId);

      stopwatch.stop();

      // 4. Assert calculation speed is strictly under the 3-second SLA (target: < 3000ms)
      final int elapsedMs = stopwatch.elapsedMilliseconds;
      expect(elapsedMs, lessThan(3000), reason: 'Offline route calculation exceeded 3 seconds SLA threshold!');
      print('🚀 Offline Routing SLA Verified! Calculated in: $elapsedMs ms (Target: < 3000ms)');

      // 5. Assert route validity
      expect(result.error, isNull, reason: 'Failed to compute a valid evacuation route: ${result.error}');
      expect(result.path, isNotEmpty);
      expect(result.path.first.id, equals(startId));
      expect(result.path.last.id, equals(endId));

      // 6. Assert dynamic safety: path MUST NOT contain N2 (flooded bridge)
      final containsBlockedNode = result.path.any((node) => node.isBlocked);
      expect(containsBlockedNode, isFalse, reason: 'Generated evacuation path routed civilian through a blocked/flooded zone!');

      // Print calculated step by step route directions
      print('🗺️ Evacuation Route Generated:');
      for (int i = 0; i < result.path.length; i++) {
        print('  Step ${i + 1}: ${result.path[i].name} (${result.path[i].id})');
      }
      print('📏 Total Evacuation Distance: ${result.totalDistance.toStringAsFixed(2)} km');
    });

    test('Assert pathfinder generates route to alternative Shelter B (N7) bypassing flooded roads under 3 seconds', () {
      const String startId = 'N1';
      const String endId = 'N7'; // Community High School Shelter

      final stopwatch = Stopwatch()..start();
      final result = routingService.findShortestPath(startId, endId);
      stopwatch.stop();

      expect(stopwatch.elapsedMilliseconds, lessThan(3000));
      expect(result.error, isNull);
      expect(result.path.first.id, equals(startId));
      expect(result.path.last.id, equals(endId));
      expect(result.path.any((n) => n.id == 'N2'), isFalse, reason: 'Avoided N2');
    });

    test('Pathfinder correctly returns failure if start or destination is blocked', () {
      const String startId = 'N1';
      const String blockedDestination = 'N2'; // Flooded bridge is blocked

      final result = routingService.findShortestPath(startId, blockedDestination);

      expect(result.path, isEmpty);
      expect(result.totalDistance, equals(0.0));
      expect(result.error, isNotNull);
      expect(result.error, contains('blocked'));
    });
  });
}
