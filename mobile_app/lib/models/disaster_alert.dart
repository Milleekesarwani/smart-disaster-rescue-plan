class DisasterAlert {
  final String id;
  final String title;
  final String description;
  final String type; // 'Flood', 'Fire', 'Medical', 'Trapped', 'Other'
  final String severity; // 'Critical', 'Warning', 'Informational'
  final String locationName;
  final String timeAgo;
  final List<double>? coordinates;

  const DisasterAlert({
    required this.id,
    required this.title,
    required this.description,
    required this.type,
    required this.severity,
    required this.locationName,
    required this.timeAgo,
    this.coordinates,
  });

  DisasterAlert copyWith({
    String? id,
    String? title,
    String? description,
    String? type,
    String? severity,
    String? locationName,
    String? timeAgo,
    List<double>? coordinates,
  }) {
    return DisasterAlert(
      id: id ?? this.id,
      title: title ?? this.title,
      description: description ?? this.description,
      type: type ?? this.type,
      severity: severity ?? this.severity,
      locationName: locationName ?? this.locationName,
      timeAgo: timeAgo ?? this.timeAgo,
      coordinates: coordinates ?? this.coordinates,
    );
  }
}
