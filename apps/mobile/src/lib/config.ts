export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3200/v1';
export const USE_FIXTURES = process.env.EXPO_PUBLIC_MOCK_FIXTURES === '1';
export const DEV_TOOLS = (typeof __DEV__ !== 'undefined' && __DEV__) || process.env.EXPO_PUBLIC_DEV_TOOLS === '1';
/** D-207: "18 or older?" is asked after OTP by default; set EXPO_PUBLIC_AGE_BEFORE_OTP=1 if app-store review requires it before login. */
export const AGE_BEFORE_OTP = process.env.EXPO_PUBLIC_AGE_BEFORE_OTP === '1';
