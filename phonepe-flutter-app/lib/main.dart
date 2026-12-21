import 'package:material_ui/material_ui.dart';

import 'app_config.dart';
import 'screens/home_screen.dart';

void main() {
  runApp(const PhonePeDemoApp());
}

class PhonePeDemoApp extends StatelessWidget {
  const PhonePeDemoApp({super.key});

  @override
  Widget build(BuildContext context) {
    final configError = AppConfig.validate();
    return MaterialApp(
      title: 'PhonePe Checkout',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF5F259F)),
        useMaterial3: true,
      ),
      home: configError == null
          ? const HomeScreen()
          : Scaffold(
              body: Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(configError, textAlign: TextAlign.center),
                ),
              ),
            ),
    );
  }
}
