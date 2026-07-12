import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../models/grocery_list.dart';
import '../../providers.dart';

/// My Lists tab: fetches and shows all lists the user is a member of.
class MyListsTab extends ConsumerStatefulWidget {
  const MyListsTab({super.key});

  @override
  ConsumerState<MyListsTab> createState() => _MyListsTabState();
}

class _MyListsTabState extends ConsumerState<MyListsTab> {
  late Future<List<GroceryList>> _listsFuture;

  @override
  void initState() {
    super.initState();
    _listsFuture = ref.read(apiServiceProvider).getLists();
  }

  Future<void> _reload() {
    final future = ref.read(apiServiceProvider).getLists();
    setState(() => _listsFuture = future);
    return future.then((_) {}, onError: (_) {});
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<GroceryList>>(
      future: _listsFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.cloud_off, size: 48),
                const SizedBox(height: 12),
                const Text('Could not load your lists'),
                const SizedBox(height: 12),
                FilledButton.tonal(onPressed: _reload, child: const Text('Retry')),
              ],
            ),
          );
        }

        final lists = snapshot.data ?? [];
        if (lists.isEmpty) {
          return Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.shopping_cart_outlined, size: 48),
                const SizedBox(height: 12),
                Text('No lists yet', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 4),
                const Text('Tap + to create your first list'),
              ],
            ),
          );
        }

        return RefreshIndicator(
          onRefresh: _reload,
          child: ListView.builder(
            physics: const AlwaysScrollableScrollPhysics(),
            itemCount: lists.length,
            itemBuilder: (context, index) {
              final list = lists[index];
              final itemCount = list.items.length;
              return ListTile(
                leading: const CircleAvatar(child: Icon(Icons.list_alt)),
                title: Text(list.name),
                subtitle: Text(
                  '$itemCount ${itemCount == 1 ? 'item' : 'items'}'
                  '${list.role != null ? ' · ${list.role}' : ''}',
                ),
                onTap: () {
                  // TODO: list detail screen (not implemented yet)
                },
              );
            },
          ),
        );
      },
    );
  }
}
