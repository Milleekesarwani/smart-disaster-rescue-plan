import 'package:flutter/foundation.dart';
import '../services/routing_service.dart';

class RoutingProvider with ChangeNotifier {
  final RoutingService _routingService = RoutingService();
  
  bool _isAirplaneMode = true; // Seed as true to demonstrate offline-first out of the box!
  String _startNodeId = 'N1';
  String _destinationNodeId = 'N6';
  PathResult? _activeRoute;
  bool _isCalculating = false;

  bool get isAirplaneMode => _isAirplaneMode;
  String get startNodeId => _startNodeId;
  String get destinationNodeId => _destinationNodeId;
  PathResult? get activeRoute => _activeRoute;
  bool get isCalculating => _isCalculating;

  Map<String, RoutingNode> get nodes => _routingService.nodes;
  List<RoutingEdge> get edges => _routingService.edges;

  void toggleAirplaneMode() {
    _isAirplaneMode = !_isAirplaneMode;
    notifyListeners();
  }

  void setStartNode(String id) {
    if (_routingService.nodes.containsKey(id)) {
      _startNodeId = id;
      _activeRoute = null; // Reset current route
      notifyListeners();
    }
  }

  void setDestinationNode(String id) {
    if (_routingService.nodes.containsKey(id)) {
      _destinationNodeId = id;
      _activeRoute = null; // Reset current route
      notifyListeners();
    }
  }

  /// Calculates the routing path using our offline Dijkstra pathfinding algorithm
  Future<void> calculateRoute() async {
    _isCalculating = true;
    _activeRoute = null;
    notifyListeners();

    // Simulate minor calculation delay (e.g. 300ms) to show progress spinner,
    // though Dijkstra itself takes < 1ms on the local graph.
    await Future.delayed(const Duration(milliseconds: 300));

    try {
      _activeRoute = _routingService.findShortestPath(_startNodeId, _destinationNodeId);
    } catch (e) {
      _activeRoute = PathResult.failure('An unexpected error occurred during local pathfinding: $e');
    } finally {
      _isCalculating = false;
      notifyListeners();
    }
  }
}
