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

  testWidgets('signup screen opens from login and renders its form', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: GroceryListApp()));

    await tester.tap(find.text("Don't have an account? Sign up"));
    await tester.pumpAndSettle();

    expect(find.text('Grocery List — Sign up'), findsOneWidget);
    expect(find.byType(TextFormField), findsNWidgets(4));
    expect(find.text('Sign up'), findsOneWidget);

    // Client-side validation: mismatched passwords are rejected before any request.
    await tester.enterText(find.byType(TextFormField).at(0), 'Simon');
    await tester.enterText(find.byType(TextFormField).at(1), 'simon@example.com');
    await tester.enterText(find.byType(TextFormField).at(2), 'password123');
    await tester.enterText(find.byType(TextFormField).at(3), 'different123');
    await tester.tap(find.text('Sign up'));
    await tester.pump();

    expect(find.text('Passwords do not match'), findsOneWidget);
  });
}
