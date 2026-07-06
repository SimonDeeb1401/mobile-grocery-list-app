import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:grocery_list_app/main.dart';

void main() {
  testWidgets('login screen renders email/password form', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: GroceryListApp()));

    expect(find.text('Grocery List — Login'), findsOneWidget);
    expect(find.byType(TextFormField), findsNWidgets(2));
    expect(find.text('Log in'), findsOneWidget);
  });
}
