/** @type {import('expo/config').Config} */
export default ({ config }) => {
  // Platform-specific API base URL
  // - Android emulator: 10.0.2.2 maps to host machine's localhost
  // - iOS simulator: localhost works directly
  // - Physical device: use machine's LAN IP (e.g., 192.168.x.x)
  // - Web: localhost works
  const getApiBaseUrl = () => {
    if (process.env.EXPO_PUBLIC_API_BASE_URL) {
      return process.env.EXPO_PUBLIC_API_BASE_URL;
    }
    // Default to localhost for web/iOS simulator
    // For Android emulator, use 10.0.2.2
    // This can be overridden via EXPO_PUBLIC_API_BASE_URL env var
    return 'http://localhost:8080';
  };

  return {
    ...config,
    extra: {
      ...config.extra,
      apiBaseUrl: getApiBaseUrl(),
      eas: {
        projectId: 'yatrik-mobile',
      },
      router: {
        origin: false,
      },
    },
    // Ensure network security config for Android
    android: {
      ...config.android,
      usesCleartextTraffic: true,
    },
    // iOS App Transport Security (ATS) configuration for development
    // Allows HTTP connections to localhost and local network IPs
    ios: {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: true,
          NSExceptionDomains: {
            localhost: {
              NSExceptionAllowsInsecureHTTPLoads: true,
            },
            '10.0.2.2': {
              NSExceptionAllowsInsecureHTTPLoads: true,
            },
            '127.0.0.1': {
              NSExceptionAllowsInsecureHTTPLoads: true,
            },
          },
        },
      },
    },
  };
};