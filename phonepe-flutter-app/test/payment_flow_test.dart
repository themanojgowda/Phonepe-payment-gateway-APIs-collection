import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:phonepe_pg_app/models.dart';
import 'package:phonepe_pg_app/services/backend_client.dart';
import 'package:phonepe_pg_app/services/payment_flow.dart';
import 'package:phonepe_pg_app/services/phonepe_gateway.dart';

class FakeGateway implements PhonePeGateway {
  FakeGateway(this.result, {this.throws = false});
  final SdkResult result;
  final bool throws;
  final List<String> requests = [];
  int inits = 0;

  @override
  Future<void> init(SdkConfig config, String flowId) async => inits++;

  @override
  Future<SdkResult> startTransaction(String request, String appSchema) async {
    requests.add(request);
    if (throws) throw Exception('boom');
    return result;
  }

  @override
  Future<List<UpiApp>> installedUpiApps() async => const [];
}

/// Fake PhonePe backend; [states] are returned by successive status calls.
MockClient backend(List<String> states, {List<Map<String, dynamic>>? orderBodies}) {
  var statusCalls = 0;
  return MockClient((request) async {
    expect(request.headers['X-Mobile-Api-Key'], 'key');
    final path = request.url.path;
    if (path == '/api/mobile/config') {
      return http.Response(
        jsonEncode({'ok': true, 'environment': 'SANDBOX', 'merchantId': 'M1', 'enableLogging': true}),
        200,
      );
    }
    if (path == '/api/mobile/orders') {
      orderBodies?.add(jsonDecode(request.body) as Map<String, dynamic>);
      return http.Response(
        jsonEncode({
          'ok': true,
          'merchantOrderId': 'MO1',
          'orderId': 'OMO1',
          'sdkRequest': '{"orderId":"OMO1"}',
        }),
        201,
      );
    }
    final state = states[statusCalls < states.length ? statusCalls : states.length - 1];
    statusCalls++;
    return http.Response(
      jsonEncode({
        'ok': true,
        'merchantOrderId': 'MO1',
        'state': state,
        'terminal': state == 'COMPLETED' || state == 'FAILED',
      }),
      200,
    );
  });
}

PaymentFlow flowFor(MockClient client, FakeGateway gateway) => PaymentFlow(
      backend: BackendClient(baseUrl: 'https://api.test', apiKey: 'key', client: client),
      gateway: gateway,
      platform: 'android',
      appSchema: 'myapp',
      delay: (_) async {},
    );

void main() {
  test('standard checkout: SDK success then polls until COMPLETED', () async {
    final gateway = FakeGateway(const SdkResult('SUCCESS'));
    final flow = flowFor(backend(['PENDING', 'PENDING', 'COMPLETED']), gateway);

    final outcome = await flow.pay(type: CheckoutType.standard, amountPaise: 10000);

    expect(outcome.state, PaymentState.success);
    expect(gateway.requests, ['{"orderId":"OMO1"}']);
    expect(gateway.inits, 1);
  });

  test('custom checkout forwards the chosen payment mode to the backend', () async {
    final bodies = <Map<String, dynamic>>[];
    final flow = flowFor(backend(['COMPLETED'], orderBodies: bodies), FakeGateway(const SdkResult('SUCCESS')));

    await flow.pay(
      type: CheckoutType.custom,
      amountPaise: 500,
      paymentMode: {'type': 'UPI_COLLECT', 'vpa': 'a@ybl'},
    );

    expect(bodies.single['checkoutType'], 'custom');
    expect(bodies.single['amount'], 500);
    expect(bodies.single['paymentMode'], {'type': 'UPI_COLLECT', 'vpa': 'a@ybl'});
  });

  test('server status wins over an SDK SUCCESS', () async {
    final flow = flowFor(backend(['FAILED']), FakeGateway(const SdkResult('SUCCESS')));
    final outcome = await flow.pay(type: CheckoutType.standard, amountPaise: 10000);
    expect(outcome.state, PaymentState.failed);
  });

  test('user interrupts: a single status check, reported as pending', () async {
    final flow = flowFor(backend(['PENDING']), FakeGateway(const SdkResult('INTERRUPTED')));
    final outcome = await flow.pay(type: CheckoutType.standard, amountPaise: 10000);
    expect(outcome.state, PaymentState.pending);
    expect(outcome.merchantOrderId, 'MO1');
  });

  test('SDK exception still resolves via server status', () async {
    final flow = flowFor(backend(['COMPLETED']), FakeGateway(const SdkResult('SUCCESS'), throws: true));
    final outcome = await flow.pay(type: CheckoutType.standard, amountPaise: 10000);
    expect(outcome.state, PaymentState.success);
  });

  test('backend errors surface as a failed outcome', () async {
    final client = MockClient((_) async => http.Response(jsonEncode({'ok': false, 'error': 'nope'}), 401));
    final outcome = await flowFor(client, FakeGateway(const SdkResult('SUCCESS')))
        .pay(type: CheckoutType.standard, amountPaise: 10000);
    expect(outcome.state, PaymentState.failed);
    expect(outcome.message, 'nope');
  });
}
