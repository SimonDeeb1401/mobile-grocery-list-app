import 'package:dio/dio.dart';

import '../config.dart';
import '../models/grocery_list.dart';
import '../models/item.dart';
import '../models/user.dart';
import 'token_storage.dart';

/// HTTP client for the backend API.
///
/// - Base URL comes from [AppConfig.apiBaseUrl] (a --dart-define, not hardcoded).
/// - An interceptor attaches the stored JWT access token to every request.
/// - On a 401 it tries one token refresh, then retries the original request.
class ApiService {
  ApiService(this._tokenStorage) : _dio = Dio(BaseOptions(baseUrl: AppConfig.apiBaseUrl)) {
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _tokenStorage.readAccessToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (error, handler) async {
          final isAuthCall = error.requestOptions.path.startsWith('/api/auth/');
          if (error.response?.statusCode == 401 && !isAuthCall && !_isRetry(error.requestOptions)) {
            try {
              await _refreshTokens();
              final response = await _retry(error.requestOptions);
              return handler.resolve(response);
            } catch (_) {
              // Fall through with the original 401 — caller must re-login.
            }
          }
          handler.next(error);
        },
      ),
    );
  }

  final Dio _dio;
  final TokenStorage _tokenStorage;

  static bool _isRetry(RequestOptions options) => options.extra['retried'] == true;

  Future<Response<dynamic>> _retry(RequestOptions options) {
    options.extra['retried'] = true;
    return _dio.fetch(options);
  }

  Future<void> _refreshTokens() async {
    final refreshToken = await _tokenStorage.readRefreshToken();
    if (refreshToken == null || refreshToken.isEmpty) {
      throw Exception('No refresh token stored');
    }
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/auth/refresh',
      data: {'refreshToken': refreshToken},
    );
    final result = AuthResult.fromJson(response.data!);
    await _tokenStorage.saveTokens(
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    );
  }

  // ---- Auth ----

  Future<AuthResult> register({required String name, required String email, required String password}) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/auth/register',
      data: {'name': name, 'email': email, 'password': password},
    );
    final result = AuthResult.fromJson(response.data!);
    await _tokenStorage.saveTokens(accessToken: result.accessToken, refreshToken: result.refreshToken);
    return result;
  }

  Future<AuthResult> login({required String email, required String password}) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/auth/login',
      data: {'email': email, 'password': password},
    );
    final result = AuthResult.fromJson(response.data!);
    await _tokenStorage.saveTokens(accessToken: result.accessToken, refreshToken: result.refreshToken);
    return result;
  }

  // ---- Lists (example vertical slice) ----

  Future<GroceryList> createList(String name, {num? budget}) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/lists',
      data: {'name': name, 'budget': ?budget},
    );
    return GroceryList.fromJson(response.data!['list'] as Map<String, dynamic>);
  }

  Future<List<GroceryList>> getLists() async {
    final response = await _dio.get<Map<String, dynamic>>('/api/lists');
    final entries = response.data!['lists'] as List<dynamic>;
    return entries.map((entry) {
      final map = entry as Map<String, dynamic>;
      return GroceryList.fromJson(
        map['list'] as Map<String, dynamic>,
        role: map['role'] as String?,
      );
    }).toList();
  }

  Future<Item> addItem(String listId, {required String name, num? quantity, String? unit, String? category}) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/lists/$listId/items',
      data: {
        'name': name,
        'quantity': ?quantity,
        'unit': ?unit,
        'category': ?category,
      },
    );
    return Item.fromJson(response.data!['item'] as Map<String, dynamic>);
  }
}
