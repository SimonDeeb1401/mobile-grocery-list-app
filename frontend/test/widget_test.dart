import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:grocery_list_app/main.dart';
import 'package:grocery_list_app/models/grocery_list.dart';
import 'package:grocery_list_app/providers.dart';
import 'package:grocery_list_app/screens/home_screen.dart';
import 'package:grocery_list_app/services/api_service.dart';
import 'package:grocery_list_app/services/token_storage.dart';

class _FakeApiService extends ApiService {
  _FakeApiService() : super(TokenStorage());

  @override
  Future<List<GroceryList>> getLists() async => [];
}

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

  testWidgets('home screen: My Lists is default and FAB only shows there', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiServiceProvider.overrideWithValue(_FakeApiService())],
        child: const MaterialApp(home: HomeScreen()),
      ),
    );
    await tester.pumpAndSettle();

    // Default tab is My Lists (AppBar title + nav label) with the FAB visible.
    expect(find.text('My Lists'), findsNWidgets(2));
    expect(find.text('No lists yet'), findsOneWidget);
    expect(find.byType(FloatingActionButton), findsOneWidget);

    // Profile tab: FAB disappears, user info placeholder shown.
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.byType(FloatingActionButton), findsNothing);
    expect(find.text('Log out'), findsOneWidget);

    // Notifications tab: still no FAB.
    await tester.tap(find.text('Notifications'));
    await tester.pumpAndSettle();
    expect(find.byType(FloatingActionButton), findsNothing);
    expect(find.text('No notifications yet'), findsOneWidget);

    // Back to My Lists: FAB returns.
    await tester.tap(find.byIcon(Icons.list_alt_outlined));
    await tester.pumpAndSettle();
    expect(find.byType(FloatingActionButton), findsOneWidget);
  });
}
