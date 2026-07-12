import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'models/user.dart';
import 'services/api_service.dart';
import 'services/socket_service.dart';
import 'services/token_storage.dart';

final tokenStorageProvider = Provider<TokenStorage>((ref) => TokenStorage());

final apiServiceProvider = Provider<ApiService>(
  (ref) => ApiService(ref.watch(tokenStorageProvider)),
);

final socketServiceProvider = Provider<SocketService>((ref) {
  final service = SocketService();
  ref.onDispose(service.disconnect);
  return service;
});

/// The user of the active session; set on login/signup, cleared on logout.
class CurrentUserNotifier extends Notifier<User?> {
  @override
  User? build() => null;

  void set(User? user) => state = user;
}

final currentUserProvider =
    NotifierProvider<CurrentUserNotifier, User?>(CurrentUserNotifier.new);
