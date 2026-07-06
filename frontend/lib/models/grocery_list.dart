import 'item.dart';

class GroceryList {
  const GroceryList({
    required this.id,
    required this.name,
    required this.ownerId,
    required this.archived,
    required this.isTemplate,
    required this.items,
    this.budget,
    this.role,
  });

  final String id;
  final String name;
  final String ownerId;
  final bool archived;
  final bool isTemplate;
  final List<Item> items;
  final num? budget;

  /// The current user's role on this list (owner/editor/viewer), when provided.
  final String? role;

  factory GroceryList.fromJson(Map<String, dynamic> json, {String? role}) => GroceryList(
        id: json['_id'] as String,
        name: json['name'] as String,
        ownerId: json['ownerId'] as String,
        archived: json['archived'] as bool? ?? false,
        isTemplate: json['isTemplate'] as bool? ?? false,
        budget: json['budget'] as num?,
        role: role,
        items: (json['items'] as List<dynamic>? ?? [])
            .map((e) => Item.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}
