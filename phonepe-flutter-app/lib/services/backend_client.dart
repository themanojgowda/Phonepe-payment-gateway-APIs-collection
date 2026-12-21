import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models.dart';

/// Talks to the merchant backend (phonepe-test-app) - never to PhonePe directly.
/// The OAuth client secret and order-token creation stay on the server.
class BackendClient {
  BackendClient({
    required this._baseUrl,
    required this.apiKey,
    http.Client? client,
    this.timeout = const Duration(seconds: 30),
  }) : _client = client ?? http.Client();

  final String _baseUrl;
  final String apiKey;
  final http.Client _client;
  final Duration timeout;

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (apiKey.isNotEmpty) 'X-Mobile-Api-Key': apiKey,
      };

  Future<SdkConfig> fetchConfig() async {
    final json = await _send('GET', '/api/mobile/config');
    return SdkConfig.fromJson(json);
  }

  /// [paymentMode] is only used for custom checkout, e.g.
  /// `{'type': 'UPI_COLLECT', 'vpa': 'name@bank'}`.
  Future<SdkOrder> createOrder({
    required CheckoutType type,
    required int amountPaise,
    required String platform,
    Map<String, dynamic>? paymentMode,
  }) async {
    final json = await _send('POST', '/api/mobile/orders', body: {
      'checkoutType': type.apiValue,
      'amount': amountPaise,
      'platform': platform,
      'paymentMode': ?paymentMode,
    });
    return SdkOrder.fromJson(json);
  }

  Future<OrderStatus> fetchStatus(String merchantOrderId, CheckoutType type) async {
    final json = await _send(
      'GET',
      '/api/mobile/orders/${Uri.encodeComponent(merchantOrderId)}/status',
      query: {'checkoutType': type.apiValue},
    );
    return OrderStatus.fromJson(json);
  }

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    Map<String, String>? query,
    Map<String, dynamic>? body,
  }) async {
    final uri = Uri.parse('$_baseUrl$path').replace(queryParameters: query);
    try {
      final request = http.Request(method, uri)..headers.addAll(_headers);
      if (body != null) request.body = jsonEncode(body);
      final response = await http.Response.fromStream(await _client.send(request).timeout(timeout));

      Map<String, dynamic>? json;
      try {
        final decoded = jsonDecode(response.body);
        if (decoded is Map<String, dynamic>) json = decoded;
      } catch (_) {}

      if (response.statusCode < 200 || response.statusCode >= 300 || json == null || json['ok'] != true) {
        throw BackendException(
          (json?['error'] as String?) ?? 'Server error (${response.statusCode}).',
          statusCode: response.statusCode,
        );
      }
      return json;
    } on TimeoutException {
      throw const BackendException('The server took too long to respond. Please try again.');
    } on http.ClientException catch (e) {
      throw BackendException('Could not reach the server: ${e.message}');
    }
  }

  void close() => _client.close();
}
