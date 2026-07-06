import 'package:flutter_riverpod/flutter_riverpod.dart';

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
