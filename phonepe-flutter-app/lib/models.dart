enum CheckoutType {
  standard,
  custom;

  String get apiValue => name;
  String get label => this == standard ? 'Standard Checkout' : 'Custom Checkout';
}

enum PaymentState { success, failed, pending }

/// Values returned by `GET /api/mobile/config`.
class SdkConfig {
  const SdkConfig({
    required this.environment,
    required this.merchantId,
    required this.enableLogging,
  });

  /// SANDBOX or PRODUCTION, as expected by `PhonePePaymentSdk.init`.
  final String environment;
  final String merchantId;
  final bool enableLogging;

  bool get isProduction => environment == 'PRODUCTION';

  factory SdkConfig.fromJson(Map<String, dynamic> json) => SdkConfig(
        environment: json['environment'] as String,
        merchantId: json['merchantId'] as String,
        enableLogging: json['enableLogging'] as bool? ?? false,
      );
}

/// Values returned by `POST /api/mobile/orders`.
class SdkOrder {
  const SdkOrder({
    required this.merchantOrderId,
    required this.orderId,
    required this.sdkRequest,
  });

  final String merchantOrderId;
  final String orderId;

  /// JSON string passed verbatim as `request` to `startTransaction`.
  final String sdkRequest;

  factory SdkOrder.fromJson(Map<String, dynamic> json) => SdkOrder(
        merchantOrderId: json['merchantOrderId'] as String,
        orderId: json['orderId'] as String,
        sdkRequest: json['sdkRequest'] as String,
      );
}

/// Authoritative order status from the backend (never from the SDK callback).
class OrderStatus {
  const OrderStatus({
    required this.merchantOrderId,
    required this.state,
    required this.terminal,
    this.amount,
    this.errorCode,
  });

  final String merchantOrderId;
  final String state;
  final bool terminal;
  final int? amount;
  final String? errorCode;

  factory OrderStatus.fromJson(Map<String, dynamic> json) => OrderStatus(
        merchantOrderId: json['merchantOrderId'] as String,
        state: json['state'] as String? ?? 'PENDING',
        terminal: json['terminal'] as bool? ?? false,
        amount: (json['amount'] as num?)?.toInt(),
        errorCode: json['errorCode'] as String?,
      );
}

/// Result of `PhonePePaymentSdk.startTransaction`. SUCCESS / FAILURE /
/// INTERRUPTED only describe the SDK session, not the payment itself.
class SdkResult {
  const SdkResult(this.status, [this.error]);

  final String status;
  final String? error;

  bool get isSuccess => status == 'SUCCESS';
}

class PaymentOutcome {
  const PaymentOutcome({
    required this.state,
    required this.message,
    this.merchantOrderId,
    this.status,
  });

  final PaymentState state;
  final String message;
  final String? merchantOrderId;
  final OrderStatus? status;
}

class BackendException implements Exception {
  const BackendException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}
