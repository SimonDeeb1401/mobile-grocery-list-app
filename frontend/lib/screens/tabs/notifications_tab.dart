import 'package:flutter/material.dart';

/// Notifications tab: placeholder until notifications are implemented.
class NotificationsTab extends StatelessWidget {
  const NotificationsTab({super.key});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.notifications_none, size: 48),
          const SizedBox(height: 12),
          Text('No notifications yet', style: Theme.of(context).textTheme.titleMedium),
        ],
      ),
    );
  }
}
