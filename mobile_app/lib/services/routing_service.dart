import 'dart:math';

class RoutingNode {
  final String id;
  final String name;
  final double latitude;
  final double longitude;
  final bool isBlocked;

  const RoutingNode({
    required this.id,
    required this.name,
    required this.latitude,
    required this.longitude,
    this.isBlocked = false,
  });
}

class RoutingEdge {
  final String startId;
  final String endId;
  final double distanceInKm; // weight
  final bool isBlocked;

  const RoutingEdge({
    required this.startId,
    required this.endId,
    required this.distanceInKm,
    this.isBlocked = false,
  });
}

class PathResult {
  final List<RoutingNode> path;
  final double totalDistance;
  final int calculationTimeMs;
  final String? error;

  const PathResult({
    required this.path,
    required this.totalDistance,
    required this.calculationTimeMs,
    this.error,
  });

  const PathResult.failure(this.error)
      : path = const [],
        totalDistance = 0.0,
        calculationTimeMs = 0;
}

class RoutingService {
  // Pre-seeded geographic graph representing a disaster zone (Sector 4)
  final Map<String, RoutingNode> _nodes = {
    'N1': const RoutingNode(id: 'N1', name: 'Sector 4 Civilian Post (Current)', latitude: 37.7749, longitude: -122.4194),
    'N2': const RoutingNode(id: 'N2', name: 'Main Street Bridge (Flooded)', latitude: 37.7770, longitude: -122.4160, isBlocked: true),
    'N3': const RoutingNode(id: 'N3', name: 'West Valley Junction', latitude: 37.7725, longitude: -122.4220),
    'N4': const RoutingNode(id: 'N4', name: 'North Ridge Road', latitude: 37.7810, longitude: -122.4180),
    'N5': const RoutingNode(id: 'N5', name: 'Highway 101 Bypass', latitude: 37.7795, longitude: -122.4110),
    'N6': const RoutingNode(id: 'N6', name: 'Safe Haven Evacuation Center', latitude: 37.7830, longitude: -122.4090),
    'N7': const RoutingNode(id: 'N7', name: 'Community High School Shelter', latitude: 37.7710, longitude: -122.4120),
  };

  final List<RoutingEdge> _edges = [
    const RoutingEdge(startId: 'N1', endId: 'N2', distanceInKm: 0.8), // Directly through bridge (blocked)
    const RoutingEdge(startId: 'N1', endId: 'N3', distanceInKm: 0.5),
    const RoutingEdge(startId: 'N1', endId: 'N4', distanceInKm: 1.2),
    const RoutingEdge(startId: 'N3', endId: 'N7', distanceInKm: 0.9), // Path to Community Shelter
    const RoutingEdge(startId: 'N4', endId: 'N5', distanceInKm: 1.1),
    const RoutingEdge(startId: 'N5', endId: 'N6', distanceInKm: 0.6), // Direct path to Safe Haven
    const RoutingEdge(startId: 'N3', endId: 'N4', distanceInKm: 1.0),
    const RoutingEdge(startId: 'N2', endId: 'N5', distanceInKm: 0.7), // Connected through bridge
    const RoutingEdge(startId: 'N7', endId: 'N5', distanceInKm: 1.8),
  ];

  Map<String, RoutingNode> get nodes => _nodes;
  List<RoutingEdge> get edges => _edges;

  /// Runs Dijkstra's Algorithm on local graph data, ignoring blocked nodes/edges.
  PathResult findShortestPath(String startId, String endId) {
    final stopwatch = Stopwatch()..start();

    if (!_nodes.containsKey(startId) || !_nodes.containsKey(endId)) {
      return const PathResult.failure('Invalid start or destination node.');
    }

    final startNode = _nodes[startId]!;
    final endNode = _nodes[endId]!;

    if (startNode.isBlocked) {
      return const PathResult.failure('Starting position is blocked by active hazards.');
    }
    if (endNode.isBlocked) {
      return const PathResult.failure('Destination evacuation center is blocked/unsafe.');
    }

    // Dijkstra's structures
    final Map<String, double> distances = {};
    final Map<String, String?> parents = {};
    final Set<String> unvisited = Set.from(_nodes.keys);

    for (final nodeId in _nodes.keys) {
      distances[nodeId] = double.infinity;
      parents[nodeId] = null;
    }
    distances[startId] = 0.0;

    // Direct adjacency map building (bidirectional roads)
    final Map<String, List<RoutingEdge>> adjacencyList = {};
    for (final nodeId in _nodes.keys) {
      adjacencyList[nodeId] = [];
    }

    for (final edge in _edges) {
      // Avoid blocked edges
      if (edge.isBlocked) continue;

      // Avoid edges that connect to blocked nodes
      if (_nodes[edge.startId]!.isBlocked || _nodes[edge.endId]!.isBlocked) continue;

      adjacencyList[edge.startId]!.add(edge);
      adjacencyList[edge.endId]!.add(
        RoutingEdge(
          startId: edge.endId,
          endId: edge.startId,
          distanceInKm: edge.distanceInKm,
        ),
      );
    }

    while (unvisited.isNotEmpty) {
      // Find unvisited node with smallest distance
      String? currentNodeId;
      double minDistance = double.infinity;

      for (final nodeId in unvisited) {
        if (distances[nodeId]! < minDistance) {
          minDistance = distances[nodeId]!;
          currentNodeId = nodeId;
        }
      }

      if (currentNodeId == null || minDistance == double.infinity) {
        // No path exists
        break;
      }

      if (currentNodeId == endId) {
        // Destination reached, reconstruct path
        final List<RoutingNode> path = [];
        String? stepId = endId;
        while (stepId != null) {
          path.insert(0, _nodes[stepId]!);
          stepId = parents[stepId];
        }

        stopwatch.stop();
        return PathResult(
          path: path,
          totalDistance: distances[endId]!,
          calculationTimeMs: stopwatch.elapsedMilliseconds,
        );
      }

      unvisited.remove(currentNodeId);

      // Relax neighbors
      for (final edge in adjacencyList[currentNodeId]!) {
        final neighborId = edge.endId;
        if (!unvisited.contains(neighborId)) continue;

        final newDistance = distances[currentNodeId]! + edge.distanceInKm;
        if (newDistance < distances[neighborId]!) {
          distances[neighborId] = newDistance;
          parents[neighborId] = currentNodeId;
        }
      }
    }

    stopwatch.stop();
    return const PathResult.failure('No accessible route found. Main roads are blocked by dynamic hazards.');
  }
}
