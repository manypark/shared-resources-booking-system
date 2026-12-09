import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:resourcehub/app/app.dart';

void main() {
  testWidgets('opens the sign-in screen', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: ResourceHubApp()));

    await tester.pumpAndSettle();

    expect(find.text('Iniciar sesion'), findsOneWidget);
  });
}
