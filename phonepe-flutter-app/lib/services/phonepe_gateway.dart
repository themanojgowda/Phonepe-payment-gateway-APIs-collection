import 'dart:convert';
import 'dart:io' show Platform;

import 'package:phonepe_payment_sdk/phonepe_payment_sdk.dart';

import '../models.dart';

/// Thin seam over the PhonePe plugin so the payment flow can be unit tested.
abstract class PhonePeGateway {
  Future<void> init(SdkConfig config, String flowId);
  Future<SdkResult> startTransaction(String request, String appSchema);

  /// Installed UPI apps as (id, label). Android ids are package names, iOS ids
  /// are the SDK target-app names (PHONEPE / GPAY / PAYTM).
  Future<List<UpiApp>> installedUpiApps();
}

class UpiApp {
  const UpiApp(this.id, this.label);
  final String id;
  final String label;
}

class PhonePeSdkGateway implements PhonePeGateway {
  String? _initializedKey;

  @override
  Future<void> init(SdkConfig config, String flowId) async {
    final key = '${config.environment}|${config.merchantId}';
    if (_initializedKey == key) return;
    final ok = await PhonePePaymentSdk.init(
      config.environment,
      config.merchantId,
      flowId,
      config.enableLogging,
    );
    if (!ok) throw const BackendException('PhonePe SDK failed to initialise.');
    _initializedKey = key;
  }

  @override
  Future<SdkResult> startTransaction(String request, String appSchema) async {
    final result = await PhonePePaymentSdk.startTransaction(request, appSchema);
    if (result == null) return const SdkResult('INTERRUPTED');
    return SdkResult(
      result['status']?.toString() ?? 'FAILURE',
      result['error']?.toString(),
    );
  }

  @override
  Future<List<UpiApp>> installedUpiApps() async {
    try {
      if (Platform.isAndroid) {
        final raw = await PhonePePaymentSdk.getUpiAppsForAndroid();
        if (raw == null) return const [];
        return (jsonDecode(raw) as List)
            .map((e) => UpiApp(e['packageName'] as String, (e['applicationName'] ?? e['packageName']) as String))
            .toList();
      }
      if (Platform.isIOS) {
        final apps = await PhonePePaymentSdk.getInstalledUpiAppsForiOS();
        return (apps ?? const [])
            .whereType<String>()
            .map((name) => UpiApp(name.toUpperCase(), name))
            .where((a) => const {'PHONEPE', 'GPAY', 'PAYTM'}.contains(a.id))
            .toList();
      }
    } catch (_) {
      // Listing installed apps is best effort; the UI falls back to PhonePe.
    }
    return const [];
  }
}
