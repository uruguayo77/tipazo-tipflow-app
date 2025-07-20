# App Reinstallation Test Plan

## Test Environment Setup

### Prerequisites
- Android device with Android 7.0+ or iOS device with iOS 13+
- Development build of the app
- Access to Supabase dashboard to monitor token changes
- Test user account

### Build Commands
```bash
# For Android
npm run build
npx cap sync android
npx cap open android

# For iOS
npm run build
npx cap sync ios
npx cap open ios
```

## Test Scenarios

### Test Case 1: Fresh Installation
**Objective**: Verify normal first-time installation flow

**Steps**:
1. Install the app for the first time
2. Open the app
3. Login with test account
4. Complete onboarding (grant all permissions)
5. Verify push notifications work

**Expected Results**:
- Onboarding is shown
- Permissions are requested
- FCM token is generated and saved
- Push notifications are received

### Test Case 2: App Reinstallation
**Objective**: Verify token regeneration after reinstall

**Steps**:
1. Note the current FCM token in Supabase
2. Send a test push notification (should work)
3. Uninstall the app completely
4. Reinstall the app
5. Login with the same test account
6. Complete onboarding again
7. Check new FCM token in Supabase
8. Send a test push notification

**Expected Results**:
- Onboarding is shown again after login
- All permissions are requested again
- New FCM token is different from the old one
- Old token is marked as inactive in database
- Push notifications work with new token

### Test Case 3: Permission Denial
**Objective**: Verify handling when permissions are denied

**Steps**:
1. Reinstall the app
2. Login
3. Deny push notification permission in onboarding
4. Complete onboarding
5. Check token status in database

**Expected Results**:
- App continues to work without push notifications
- No token is saved in database
- No errors are thrown

### Test Case 4: Multiple Devices
**Objective**: Verify multiple device handling

**Steps**:
1. Install app on Device A
2. Complete onboarding and verify push works
3. Install app on Device B with same account
4. Complete onboarding on Device B
5. Check tokens in database
6. Send push notification

**Expected Results**:
- Both devices have active tokens
- Both devices receive notifications
- Reinstalling on one device doesn't affect the other

### Test Case 5: Token Persistence
**Objective**: Verify token survives app restarts

**Steps**:
1. Install and complete onboarding
2. Note FCM token
3. Force close the app
4. Reopen the app
5. Check if same token is used

**Expected Results**:
- Same token is maintained
- No new token is generated
- Onboarding is not shown again

## Debugging Steps

### Check Installation Detection
```javascript
// In browser console while app is running
localStorage.getItem('app_installation_id')
localStorage.getItem('force_token_regeneration')
localStorage.getItem('last_fcm_token')
```

### Monitor Token Changes
1. Open Supabase dashboard
2. Navigate to Table Editor > push_notification_tokens
3. Filter by user_id
4. Watch for new entries and is_active changes

### Check Logs
```bash
# For Android
adb logcat | grep -i "push\|fcm\|token"

# For iOS (in Xcode)
# Filter console by "push" or "token"
```

## Common Issues and Solutions

### Issue: Onboarding not showing after reinstall
**Check**:
- localStorage is being cleared properly
- AuthContext is checking for reinstallation
- User data is being cleared

### Issue: Old token still active
**Check**:
- Database update query is executing
- Network connection during token save
- Supabase permissions

### Issue: Push not working after reinstall
**Check**:
- New token is different from old
- Token is saved to database
- Firebase/APNs configuration

## Test Data

### Test Push Notification Payload
```json
{
  "to": "<FCM_TOKEN>",
  "notification": {
    "title": "Test Reinstall",
    "body": "This is a test after app reinstall"
  },
  "data": {
    "type": "test",
    "timestamp": "2025-01-19T21:00:00Z"
  }
}
```

### SQL Queries for Verification
```sql
-- Check user's tokens
SELECT * FROM push_notification_tokens 
WHERE user_id = '<USER_ID>'
ORDER BY created_at DESC;

-- Check active tokens
SELECT COUNT(*) as active_count 
FROM push_notification_tokens 
WHERE user_id = '<USER_ID>' AND is_active = true;

-- Deactivate all tokens (for testing)
UPDATE push_notification_tokens 
SET is_active = false 
WHERE user_id = '<USER_ID>';
```

## Success Criteria

- [ ] App detects reinstallation correctly
- [ ] Onboarding is shown after reinstall + login
- [ ] Permissions are re-requested
- [ ] New FCM token is generated
- [ ] Old tokens are deactivated
- [ ] Push notifications work with new token
- [ ] No errors in console logs
- [ ] Works on both Android and iOS

## Notes

- Test on real devices, not emulators (push notifications may not work properly on emulators)
- Allow time for token propagation (may take 1-2 minutes)
- Check Firebase Console for any configuration issues
- Ensure test device has internet connection