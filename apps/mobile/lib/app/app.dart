import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:resourcehub/app/router/app_router.dart';

class ResourceHubApp extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);

    return MaterialApp.router(
      title: 'ResourceHub',
      theme: ThemeData(useMaterial3: true),
      routerConfig: router,
    );
  }
}
