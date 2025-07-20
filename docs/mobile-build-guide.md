# Mobile Build Guide for Testing App Reinstallation

## Prerequisites

1. **Node.js** and **npm** installed
2. **Android Studio** (for Android builds)
3. **Xcode** (for iOS builds - macOS only)
4. **Capacitor CLI** installed (already in package.json)

## Building for Android

### 1. Build the Web App
```bash
# Stop the dev server if running (Ctrl+C)
# Build the production version
npm run build
```

### 2. Sync with Capacitor
```bash
# Add Android platform if not already added
npx cap add android

# Sync the web build to native project
npx cap sync android
```

### 3. Open in Android Studio
```bash
npx cap open android
```

### 4. Configure Firebase (if not already done)
1. Download `google-services.json` from Firebase Console
2. Place it in `android/app/` directory
3. Ensure Firebase is properly configured in `android/build.gradle`

### 5. Build and Run
1. In Android Studio, select your device/emulator
2. Click "Run" button or press Shift+F10
3. The app will be installed on your device

## Building for iOS

### 1. Build the Web App
```bash
# Stop the dev server if running (Ctrl+C)
# Build the production version
npm run build
```

### 2. Sync with Capacitor
```bash
# Add iOS platform if not already added
npx cap add ios

# Sync the web build to native project
npx cap sync ios
```

### 3. Open in Xcode
```bash
npx cap open ios
```

### 4. Configure Push Notifications
1. Enable Push Notifications capability in Xcode
2. Configure APNs certificates in Apple Developer Portal
3. Add the certificates to Firebase Console

### 5. Build and Run
1. Select your device in Xcode
2. Click "Run" button or press Cmd+R
3. The app will be installed on your device

## Quick Commands Reference

### Full Build Process (Android)
```bash
# One-liner for Android
npm run build && npx cap sync android && npx cap open android
```

### Full Build Process (iOS)
```bash
# One-liner for iOS
npm run build && npx cap sync ios && npx cap open ios
```

### Update After Code Changes
```bash
# After making code changes
npm run build && npx cap sync
```

## Testing the Reinstallation Feature

### On Android
1. Build and install the app
2. Complete onboarding and verify push works
3. Long press app icon → App info → Uninstall
4. Build and install again
5. Login and verify onboarding shows

### On iOS
1. Build and install the app
2. Complete onboarding and verify push works
3. Long press app icon → Remove App → Delete App
4. Build and install again
5. Login and verify onboarding shows

## Debugging Tips

### View Console Logs (Android)
```bash
# Connect device via USB and enable USB debugging
adb logcat | grep -i "capacitor\|push\|fcm"
```

### View Console Logs (iOS)
- Use Xcode's console output
- Or use Safari Web Inspector for web console logs

### Check Local Storage
```javascript
// In Safari/Chrome DevTools while debugging
window.localStorage
```

### Force Clear App Data (Android)
```bash
adb shell pm clear com.radar.safety
```

## Common Issues

### Issue: Build fails with "SDK not found"
**Solution**: Ensure Android SDK is installed and ANDROID_HOME is set

### Issue: iOS build fails with signing error
**Solution**: Configure signing team in Xcode project settings

### Issue: Push notifications not working
**Solution**: Check Firebase/APNs configuration and certificates

### Issue: App crashes on launch
**Solution**: Check native logs for errors, ensure all plugins are properly installed

## Environment Variables

Make sure `.env` file exists with:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_FIREBASE_CONFIG=your_firebase_config_json
```

## Production Build Notes

For production releases:
1. Update version in `package.json`
2. Update version in native projects
3. Build with production flag
4. Test thoroughly before release
5. Generate signed APK/IPA for store submission