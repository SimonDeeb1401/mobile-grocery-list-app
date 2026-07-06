import 'dart:async';

import 'package:socket_io_client/socket_io_client.dart' as io;

import '../config.dart';
import '../models/item.dart';

/// Payload of the server's `item:added` broadcast.
class ItemAddedEvent {
  const ItemAddedEvent({required this.listId, required this.item});

  final String listId;
  final Item item;
}

/// Socket.io client: connects with the JWT access token in the handshake,
/// joins per-list rooms, and exposes item update events as a stream.
class SocketService {
  io.Socket? _socket;
  final _itemAddedController = StreamController<ItemAddedEvent>.broadcast();

  Stream<ItemAddedEvent> get onItemAdded => _itemAddedController.stream;

  bool get isConnected => _socket?.connected ?? false;

  /// Connects to the backend, authenticating with the same JWT access token
  /// used for HTTP calls (verified server-side during the handshake).
  void connect(String accessToken) {
    disconnect();
    final socket = io.io(
      AppConfig.apiBaseUrl,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': accessToken})
          .disableAutoConnect()
          .build(),
    );

    socket.on('item:added', (data) {
      if (data is Map) {
        final map = Map<String, dynamic>.from(data);
        _itemAddedController.add(ItemAddedEvent(
          listId: map['listId'] as String,
          item: Item.fromJson(Map<String, dynamic>.from(map['item'] as Map)),
        ));
      }
    });

    socket.connect();
    _socket = socket;
  }

  /// Joins the room for [listId]. The server only admits actual list members.
  /// Completes with true when the server acks the join.
  Future<bool> joinList(String listId) {
    final socket = _socket;
    if (socket == null) return Future.value(false);
    final completer = Completer<bool>();
    socket.emitWithAck('list:join', {'listId': listId}, ack: (response) {
      final ok = response is Map && response['ok'] == true;
      if (!completer.isCompleted) completer.complete(ok);
    });
    return completer.future;
  }

  void leaveList(String listId) {
    _socket?.emit('list:leave', {'listId': listId});
  }

  void disconnect() {
    _socket?.dispose();
    _socket = null;
  }
}
