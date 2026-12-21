import 'package:flutter/foundation.dart';

/// Build-time configuration, supplied with `--dart-define`:
///
///   flutter build apk --release \
///     --dart-define=API_BASE_URL=https://your-backend \
///     --dart-define=MOBILE_API_KEY=your-mobile-api-key
///
/// The PhonePe environment (SANDBOX / PRODUCTION) and merchantId are never
/// configured in the app: they come from the backend's /api/mobile/config, so
/// flipping the server's DEFAULT_ENV is all it takes to go live.
class AppConfig {
  static const String _apiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static const String mobileApiKey = String.fromEnvironment('MOBILE_API_KEY');

  /// URL scheme registered in ios/Runner/Info.plist (CFBundleURLTypes). PhonePe
  /// uses it to return the user to this app on iOS.
  static const String iosUrlScheme =
      String.fromEnvironment('IOS_URL_SCHEME', defaultValue: 'phonepepgapp');

  static String get baseUrl {
    if (_apiBaseUrl.isNotEmpty) return _apiBaseUrl.replaceAll(RegExp(r'/+$'), '');
    if (kReleaseMode) return '';
    // Local backend (`npm run dev` in phonepe-test-app/server) for debug runs.
    return defaultTargetPlatform == TargetPlatform.android
        ? 'http://10.0.2.2:4000'
        : 'http://localhost:4000';
  }

  /// Returns a human readable problem, or null when the config is usable.
  static String? validate() {
    final url = baseUrl;
    if (url.isEmpty) {
      return 'API_BASE_URL is not set. Build with --dart-define=API_BASE_URL=https://your-backend';
    }
    final uri = Uri.tryParse(url);
    if (uri == null || !uri.hasAuthority) return 'API_BASE_URL is not a valid URL: $url';
    if (kReleaseMode && uri.scheme != 'https') {
      return 'Release builds require an https API_BASE_URL.';
    }
    if (kReleaseMode && mobileApiKey.isEmpty) {
      return 'MOBILE_API_KEY is not set. Build with --dart-define=MOBILE_API_KEY=...';
    }
    return null;
  }
}
