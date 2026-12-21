import '../models.dart';
import 'backend_client.dart';
import 'phonepe_gateway.dart';

/// Orchestrates one payment, following PhonePe's integration steps:
///   1. backend creates the SDK order (token)      -> POST /api/mobile/orders
///   2. app calls PhonePePaymentSdk.startTransaction
///   3. backend is asked for the authoritative status -> GET .../status
/// The SDK result (SUCCESS / FAILURE / INTERRUPTED) is never trusted on its own.
class PaymentFlow {
  PaymentFlow({
    required this.backend,
    required this.gateway,
    required this.platform,
    required this.appSchema,
    this.pollInterval = const Duration(seconds: 15),
    this.maxPollDuration = const Duration(minutes: 5),
    Future<void> Function(Duration)? delay,
  }) : _delay = delay ?? Future.delayed;

  final BackendClient backend;
  final PhonePeGateway gateway;

  /// `android` or `ios`; decides how a custom UPI intent request is built.
  final String platform;
  final String appSchema;
  final Duration pollInterval;
  final Duration maxPollDuration;
  final Future<void> Function(Duration) _delay;

  SdkConfig? _config;

  Future<SdkConfig> _ensureInitialised() async {
    final config = _config ??= await backend.fetchConfig();
    await gateway.init(config, 'flow${DateTime.now().millisecondsSinceEpoch}');
    return config;
  }

  Future<PaymentOutcome> pay({
    required CheckoutType type,
    required int amountPaise,
    Map<String, dynamic>? paymentMode,
    void Function(String step)? onStep,
  }) async {
    try {
      onStep?.call('Initialising PhonePe SDK…');
      await _ensureInitialised();

      onStep?.call('Creating order…');
      final order = await backend.createOrder(
        type: type,
        amountPaise: amountPaise,
        platform: platform,
        paymentMode: paymentMode,
      );

      onStep?.call('Waiting for payment…');
      var sdkResult = const SdkResult('INTERRUPTED');
      try {
        sdkResult = await gateway.startTransaction(order.sdkRequest, appSchema);
      } catch (e) {
        sdkResult = SdkResult('FAILURE', e.toString());
      }

      onStep?.call('Confirming payment status…');
      return await _resolve(order.merchantOrderId, type, sdkResult, onStep);
    } on BackendException catch (e) {
      return PaymentOutcome(state: PaymentState.failed, message: e.message);
    } catch (e) {
      return PaymentOutcome(state: PaymentState.failed, message: 'Payment could not be started: $e');
    }
  }

  /// Re-checks an order that was left PENDING (e.g. from a "Check status" button).
  Future<PaymentOutcome> recheck(String merchantOrderId, CheckoutType type) async {
    try {
      return _toOutcome(await backend.fetchStatus(merchantOrderId, type), null);
    } on BackendException catch (e) {
      return PaymentOutcome(state: PaymentState.pending, message: e.message, merchantOrderId: merchantOrderId);
    }
  }

  Future<PaymentOutcome> _resolve(
    String merchantOrderId,
    CheckoutType type,
    SdkResult sdkResult,
    void Function(String step)? onStep,
  ) async {
    // If the SDK did not report success the user most likely backed out, so one
    // authoritative check is enough; otherwise poll until a terminal state.
    final deadline = sdkResult.isSuccess ? maxPollDuration : Duration.zero;
    var waited = Duration.zero;
    OrderStatus? last;
    while (true) {
      try {
        last = await backend.fetchStatus(merchantOrderId, type);
        if (last.terminal) return _toOutcome(last, sdkResult);
      } on BackendException {
        // Transient status failures are retried until the deadline.
      }
      if (waited >= deadline) break;
      await _delay(pollInterval);
      waited += pollInterval;
    }
    return _toOutcome(last, sdkResult, merchantOrderId: merchantOrderId);
  }

  PaymentOutcome _toOutcome(OrderStatus? status, SdkResult? sdkResult, {String? merchantOrderId}) {
    final id = status?.merchantOrderId ?? merchantOrderId;
    if (status != null && status.state == 'COMPLETED') {
      return PaymentOutcome(state: PaymentState.success, message: 'Payment successful.', merchantOrderId: id, status: status);
    }
    if (status != null && status.state == 'FAILED') {
      return PaymentOutcome(
        state: PaymentState.failed,
        message: 'Payment failed${status.errorCode != null ? ' (${status.errorCode})' : ''}.',
        merchantOrderId: id,
        status: status,
      );
    }
    final interrupted = sdkResult != null && !sdkResult.isSuccess;
    return PaymentOutcome(
      state: PaymentState.pending,
      message: interrupted
          ? 'Payment was not completed${sdkResult.error != null && sdkResult.error != 'null' ? ': ${sdkResult.error}' : '.'}'
          : 'Payment is still being processed. Check the status again shortly.',
      merchantOrderId: id,
      status: status,
    );
  }
}
