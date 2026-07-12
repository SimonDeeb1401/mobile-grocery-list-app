/// App configuration resolved at build time.
///
/// Pass the backend URL with a dart-define instead of hardcoding it:
///   flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000   (Android emulator)
///   flutter run --dart-define=API_BASE_URL=http://localhost:3000  (iOS simulator)
///   flutter run --dart-define=API_BASE_URL=http://192.168.1.108:3000 (Physical device)
class AppConfig {
  AppConfig._();

  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:3000',
  );
}
