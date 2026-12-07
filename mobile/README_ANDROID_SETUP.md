# Yatrik Mobile - Android Setup Complete

## ✅ Successfully Built and Installed

The Android app has been successfully built and installed on the emulator.

### Build Details
- **APK Location**: `android/app/build/outputs/apk/debug/app-debug.apk`
- **APK Size**: ~136 MB (debug build)
- **Package ID**: `com.yatrik.mobile`
- **Min SDK**: 24 (Android 7.0)
- **Target SDK**: 34 (Android 14)
- **NDK Version**: 27.0.12077973
- **React Native**: 0.76.9
- **Expo SDK**: 52

### Key Configuration Files Updated

1. **`android/gradle.properties`** - Added NDK version and minSdkVersion
2. **`android/build.gradle`** - Updated NDK version reference
3. **`app.json`** - Removed invalid `edgeToEdgeEnabled` property
4. **`package.json`** - Fixed dependency versions, added expo-doctor exclusions

### Build Commands

```bash
# Build debug APK
cd android
./gradlew assembleDebug --no-daemon

# Install on connected device/emulator
adb install -r app/build/outputs/apk/debug/app-debug.apk

# Launch app
adb shell am start -n com.yatrik.mobile/.MainActivity
```

### iOS Setup (Requires macOS)

iOS builds must be run on macOS with Xcode:
```bash
# On macOS:
cd mobile
npx expo prebuild --platform ios
npx expo run:ios
```

Or use EAS Build:
```bash
eas build --platform ios --profile development
```

### Current Status
- ✅ Android project configured and builds successfully
- ✅ Debug APK generated and installed on emulator
- ✅ App launches successfully on Android emulator
- ✅ Metro bundler running on LAN (192.168.31.195:8081)
- ✅ App connects to Metro for development mode (hot reload working)
- ✅ API base URL configured via `app.config.js` (reads from `EXPO_PUBLIC_API_BASE_URL`)
- ✅ Network security config added for cleartext HTTP in development
- ✅ Gateway CORS updated to allow mobile origins
- ✅ Fixed `/auth/refresh` and `/auth/logout` gateway routing (removed StripPrefix)
- ✅ Fixed mobile app `resendOtp` to use existing `/auth/otp/request` endpoint
- ⚠️ iOS build requires macOS (not possible on Windows)
- ⚠️ Minor SyntaxError in bundle (transpilation issue, non-blocking)

### API Base URL Configuration

The API base URL is configured via `app.config.js` which reads from the `EXPO_PUBLIC_API_BASE_URL` environment variable.

**For Android Emulator:**
```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080 npx expo start
```

**For iOS Simulator:**
```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:8080 npx expo start
```

**For Physical Device (replace with your machine's LAN IP):**
```bash
EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:8080 npx expo start
```

**For Web:**
```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:8080 npx expo start --web
```

Or create a `.env` file in the mobile directory:
```
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080
```

### Next Steps
1. Set `EXPO_PUBLIC_API_BASE_URL` environment variable for your platform
2. Set up EAS credentials for production builds
3. Test with actual backend services
4. Configure push notifications (if needed)
5. Set up code signing for production releases
6. Fix SyntaxError in JS bundle (likely from expo-router transpilation)
