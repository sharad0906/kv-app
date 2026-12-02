export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3200/v1';
export const USE_FIXTURES = process.env.EXPO_PUBLIC_MOCK_FIXTURES === '1';
export const DEV_TOOLS = (typeof __DEV__ !== 'undefined' && __DEV__) || process.env.EXPO_PUBLIC_DEV_TOOLS === '1';
