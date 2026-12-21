import 'dart:io' show Platform;

import 'package:material_ui/material_ui.dart';

import '../app_config.dart';
import '../models.dart';
import '../services/backend_client.dart';
import '../services/payment_flow.dart';
import '../services/phonepe_gateway.dart';

enum CustomMode { upiIntent, upiCollect, netBanking }

const _banks = {
  'ICIC': 'ICICI Bank',
  'HDFC': 'HDFC Bank',
  'SBIN': 'State Bank of India',
  'UTIB': 'Axis Bank',
  'KKBK': 'Kotak Mahindra Bank',
};

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, this.flow, this.gateway});

  /// Injectable for tests; defaults are wired to the real backend and SDK.
  final PaymentFlow? flow;
  final PhonePeGateway? gateway;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late final PhonePeGateway _gateway = widget.gateway ?? PhonePeSdkGateway();
  late final PaymentFlow _flow = widget.flow ??
      PaymentFlow(
        backend: BackendClient(baseUrl: AppConfig.baseUrl, apiKey: AppConfig.mobileApiKey),
        gateway: _gateway,
        platform: Platform.isIOS ? 'ios' : 'android',
        appSchema: AppConfig.iosUrlScheme,
      );

  final _amountController = TextEditingController(text: '100');
  final _vpaController = TextEditingController();

  CheckoutType _type = CheckoutType.standard;
  CustomMode _mode = CustomMode.upiIntent;
  String _bankId = _banks.keys.first;
  List<UpiApp> _upiApps = const [];
  String? _upiApp;

  bool _busy = false;
  String _step = '';
  PaymentOutcome? _outcome;
  String? _lastOrderId;
  CheckoutType? _lastOrderType;

  @override
  void initState() {
    super.initState();
    _gateway.installedUpiApps().then((apps) {
      if (!mounted) return;
      setState(() {
        _upiApps = apps;
        _upiApp = apps.isNotEmpty ? apps.first.id : null;
      });
    });
  }

  @override
  void dispose() {
    _amountController.dispose();
    _vpaController.dispose();
    super.dispose();
  }

  int? get _amountPaise {
    final rupees = double.tryParse(_amountController.text.trim());
    if (rupees == null) return null;
    final paise = (rupees * 100).round();
    return paise >= 100 ? paise : null;
  }

  Map<String, dynamic>? _buildPaymentMode() {
    if (_type == CheckoutType.standard) return null;
    switch (_mode) {
      case CustomMode.upiIntent:
        final app = _upiApp;
        return Platform.isIOS
            ? {'type': 'UPI_INTENT', 'targetApp': app ?? 'PHONEPE'}
            : {'type': 'UPI_INTENT', 'targetAppPackageName': app ?? 'com.phonepe.app'};
      case CustomMode.upiCollect:
        return {'type': 'UPI_COLLECT', 'vpa': _vpaController.text.trim()};
      case CustomMode.netBanking:
        return {'type': 'NET_BANKING', 'bankId': _bankId};
    }
  }

  Future<void> _pay() async {
    final amount = _amountPaise;
    if (amount == null) {
      _snack('Enter an amount of at least ₹1.');
      return;
    }
    if (_type == CheckoutType.custom && _mode == CustomMode.upiCollect && _vpaController.text.trim().isEmpty) {
      _snack('Enter a UPI ID.');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _outcome = null;
    });
    final type = _type;
    final outcome = await _flow.pay(
      type: type,
      amountPaise: amount,
      paymentMode: _buildPaymentMode(),
      onStep: (s) {
        if (mounted) setState(() => _step = s);
      },
    );
    if (!mounted) return;
    setState(() {
      _busy = false;
      _outcome = outcome;
      _lastOrderId = outcome.merchantOrderId;
      _lastOrderType = type;
    });
  }

  Future<void> _recheck() async {
    final id = _lastOrderId;
    final type = _lastOrderType;
    if (id == null || type == null) return;
    setState(() => _busy = true);
    final outcome = await _flow.recheck(id, type);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _outcome = outcome;
    });
  }

  void _snack(String message) =>
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('PhonePe Checkout')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SegmentedButton<CheckoutType>(
            segments: [
              for (final t in CheckoutType.values) ButtonSegment(value: t, label: Text(t.label)),
            ],
            selected: {_type},
            onSelectionChanged: _busy ? null : (s) => setState(() => _type = s.first),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _amountController,
            enabled: !_busy,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: const InputDecoration(labelText: 'Amount (₹)', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 16),
          if (_type == CheckoutType.standard)
            const Text('PhonePe shows its payment page with all enabled payment options.')
          else
            ..._customOptions(),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _busy ? null : _pay,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Text(_busy ? _step : 'Pay'),
            ),
          ),
          if (_busy) const Padding(padding: EdgeInsets.only(top: 16), child: LinearProgressIndicator()),
          if (_outcome != null) _OutcomeCard(outcome: _outcome!, onRecheck: _busy ? null : _recheck),
        ],
      ),
    );
  }

  List<Widget> _customOptions() {
    return [
      DropdownButtonFormField<CustomMode>(
        initialValue: _mode,
        decoration: const InputDecoration(labelText: 'Payment method', border: OutlineInputBorder()),
        items: const [
          DropdownMenuItem(value: CustomMode.upiIntent, child: Text('UPI app (Intent)')),
          DropdownMenuItem(value: CustomMode.upiCollect, child: Text('UPI ID (Collect)')),
          DropdownMenuItem(value: CustomMode.netBanking, child: Text('Net Banking')),
        ],
        onChanged: _busy ? null : (m) => setState(() => _mode = m ?? _mode),
      ),
      const SizedBox(height: 16),
      switch (_mode) {
        CustomMode.upiIntent => _upiApps.isEmpty
            ? const Text('No UPI apps detected - PhonePe will be used.')
            : DropdownButtonFormField<String>(
                initialValue: _upiApp,
                decoration: const InputDecoration(labelText: 'UPI app', border: OutlineInputBorder()),
                items: [for (final a in _upiApps) DropdownMenuItem(value: a.id, child: Text(a.label))],
                onChanged: _busy ? null : (v) => setState(() => _upiApp = v),
              ),
        CustomMode.upiCollect => TextField(
            controller: _vpaController,
            enabled: !_busy,
            keyboardType: TextInputType.emailAddress,
            autocorrect: false,
            decoration: const InputDecoration(labelText: 'UPI ID (name@bank)', border: OutlineInputBorder()),
          ),
        CustomMode.netBanking => DropdownButtonFormField<String>(
            initialValue: _bankId,
            decoration: const InputDecoration(labelText: 'Bank', border: OutlineInputBorder()),
            items: [for (final e in _banks.entries) DropdownMenuItem(value: e.key, child: Text(e.value))],
            onChanged: _busy ? null : (v) => setState(() => _bankId = v ?? _bankId),
          ),
      },
    ];
  }
}

class _OutcomeCard extends StatelessWidget {
  const _OutcomeCard({required this.outcome, required this.onRecheck});

  final PaymentOutcome outcome;
  final VoidCallback? onRecheck;

  @override
  Widget build(BuildContext context) {
    final (color, icon) = switch (outcome.state) {
      PaymentState.success => (Colors.green, Icons.check_circle),
      PaymentState.failed => (Colors.red, Icons.error),
      PaymentState.pending => (Colors.orange, Icons.hourglass_top),
    };
    return Card(
      margin: const EdgeInsets.only(top: 24),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Icon(icon, color: color),
              const SizedBox(width: 8),
              Expanded(child: Text(outcome.message, style: Theme.of(context).textTheme.titleMedium)),
            ]),
            if (outcome.merchantOrderId != null) ...[
              const SizedBox(height: 8),
              SelectableText('Order: ${outcome.merchantOrderId}'),
            ],
            if (outcome.state == PaymentState.pending && outcome.merchantOrderId != null)
              TextButton(onPressed: onRecheck, child: const Text('Check status')),
          ],
        ),
      ),
    );
  }
}
