/// Grocery list item — mirrors the embedded item subdocument on the backend.
class Item {
  const Item({
    required this.id,
    required this.name,
    required this.quantity,
    required this.unit,
    required this.category,
    required this.checked,
    required this.version,
    this.notes,
    this.addedBy,
    this.checkedBy,
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String name;
  final num quantity;
  final String unit;
  final String category;
  final bool checked;

  /// Optimistic-concurrency counter (see backend Item.version).
  final int version;
  final String? notes;
  final String? addedBy;
  final String? checkedBy;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Item.fromJson(Map<String, dynamic> json) => Item(
        id: json['_id'] as String,
        name: json['name'] as String,
        quantity: json['quantity'] as num? ?? 1,
        unit: json['unit'] as String? ?? 'piece',
        category: json['category'] as String? ?? 'other',
        checked: json['checked'] as bool? ?? false,
        version: json['version'] as int? ?? 0,
        notes: json['notes'] as String?,
        addedBy: json['addedBy'] as String?,
        checkedBy: json['checkedBy'] as String?,
        createdAt: json['createdAt'] != null ? DateTime.tryParse(json['createdAt'] as String) : null,
        updatedAt: json['updatedAt'] != null ? DateTime.tryParse(json['updatedAt'] as String) : null,
      );
}
