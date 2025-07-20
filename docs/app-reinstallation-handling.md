# App Reinstallation Detection and Token Regeneration

## Overview

This document describes the implementation of automatic app reinstallation detection and push notification token regeneration for the RADAR Safety Alert Zone application.

## Problem Statement

When users reinstall the mobile app, the following issues occur:
- The old FCM token becomes invalid but remains in the database
- Push notifications stop working because the server tries to use the old token
- Geolocation and notification permissions are not re-requested
- The onboarding process is not shown again

## Solution Implementation

### 1. App Installation Detector (`src/utils/appInstallationDetector.ts`)

A singleton service that detects app reinstallation by:
- Generating a unique installation ID on first launch
- Checking for missing user data indicators (auth tokens, onboarding status, FCM tokens)
- Marking when token regeneration is needed
- Clearing old user data on reinstallation

Key methods:
- `checkAndUpdateInstallation()`: Returns true if app was reinstalled
- `markTokenForRegeneration()`: Flags that a new FCM token is needed
- `clearUserDataOnReinstall()`: Removes all cached user data
- `saveCurrentToken()`: Stores FCM token for comparison

### 2. AuthContext Updates (`src/contexts/AuthContext.tsx`)

The authentication context now:
- Checks for app reinstallation on initialization
- Forces onboarding when reinstallation is detected
- Clears user data and marks token for regeneration
- Prevents auto-initialization of push notifications until onboarding completes

### 3. PushNotificationService Updates (`src/services/pushNotificationService.ts`)

Enhanced token handling:
- Checks if token regeneration is needed due to reinstallation
- Forces deactivation of ALL old tokens when reinstalling
- Saves new token locally for future comparison
- Properly handles the token regeneration flag

### 4. Onboarding Flow

The onboarding process (`src/components/onboarding/OnboardingMinimal.tsx`):
- Requests geolocation permission
- Requests push notification permission
- Uses `requestPermissionsAndInitialize()` which handles reinstallation
- Ensures new FCM token is generated and saved

## How It Works

1. **App Launch**: When the app starts, `AppInstallationDetector` checks if this is a reinstallation
2. **Reinstallation Detected**: If yes, it:
   - Clears all old user data
   - Sets `force_token_regeneration` flag
   - Forces onboarding to show
3. **User Login**: When user signs in:
   - System checks if token regeneration is needed
   - If yes, onboarding is shown instead of auto-initializing push
4. **Onboarding**: User goes through:
   - Location permission request
   - Push notification permission request
   - New FCM token is generated
5. **Token Save**: When new token is received:
   - All old tokens are deactivated
   - New token is saved to database
   - Token regeneration flag is cleared

## Testing

To test the implementation:

1. Install the app and complete onboarding
2. Note that push notifications work
3. Uninstall the app
4. Reinstall the app
5. Login with the same account
6. Verify that:
   - Onboarding is shown again
   - Permissions are requested again
   - Push notifications work after completing onboarding

## Benefits

- Automatic detection of app reinstallation
- No manual intervention needed from users
- Push notifications continue working after reinstall
- Clean permission flow through onboarding
- Old tokens are properly deactivated

## Technical Details

### Local Storage Keys

- `app_installation_id`: Unique ID for this installation
- `app_installation_timestamp`: When app was installed
- `force_token_regeneration`: Flag indicating token needs refresh
- `last_fcm_token`: Previously saved FCM token
- `{userId}_onboarding_completed`: User-specific onboarding status

### Database Changes

No database schema changes required. The system uses existing tables:
- `push_notification_tokens`: Stores FCM tokens with `is_active` flag

### Edge Cases Handled

- Web platform (no reinstallation detection needed)
- Multiple devices per user
- Token already exists in database
- Permission denied scenarios
- Network errors during token registration