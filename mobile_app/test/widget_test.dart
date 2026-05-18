import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:sdrp_mobile/main.dart';

void main() {
  testWidgets('Phase 4.1: UI Navigation & Crowd Reporting UI Verification', (WidgetTester tester) async {
    // Build our app and trigger a frame.
    await tester.pumpWidget(const SDRPApp());

    // Verify that the Home Screen loads correctly with mock alerts.
    expect(find.text('Local Alerts'), findsOneWidget);
    expect(find.text('Flood Warning'), findsOneWidget);
    expect(find.text('Sector 4, Main Street'), findsOneWidget);

    // Verify the floating action button exists
    expect(find.byIcon(Icons.add_alert), findsOneWidget);
    expect(find.text('Report Danger'), findsOneWidget);

    // Tap the 'Report Danger' button and trigger a frame.
    await tester.tap(find.byIcon(Icons.add_alert));
    await tester.pumpAndSettle(); // Wait for navigation animation to finish

    // Verify we are on the Report Screen
    expect(find.text('Submit Report'), findsOneWidget);
    expect(find.text('Description'), findsOneWidget);

    // Prepare finder for the submit button
    final submitButtonFinder = find.text('Serialize & Broadcast SOS via SMS');

    // Scroll button into view to ensure it can receive hit-test events in 800x600 size
    await tester.ensureVisible(submitButtonFinder);
    await tester.pumpAndSettle();

    // Attempt to submit without entering description (Validation test)
    await tester.tap(submitButtonFinder);
    await tester.pump();

    // Verify validation error appears
    expect(find.text('Please enter a description'), findsOneWidget);

    // Enter valid description
    final descriptionFieldFinder = find.widgetWithText(TextFormField, 'Description');
    await tester.ensureVisible(descriptionFieldFinder);
    await tester.pumpAndSettle();
    
    await tester.enterText(descriptionFieldFinder, 'Trapped on second floor due to rising water.');
    await tester.pump();

    // Scroll button into view again before clicking to submit
    await tester.ensureVisible(submitButtonFinder);
    await tester.pumpAndSettle();
    
    // Tap submit again
    await tester.tap(submitButtonFinder);
    await tester.pumpAndSettle();

    // Verify we navigated back to the Home Screen after successful submission
    expect(find.text('Local Alerts'), findsOneWidget);
    // Verify the offline SMS fallback snackbar appeared
    expect(find.text('Device Offline. Dispatched via emergency SMS payload!'), findsOneWidget);
  });
}
