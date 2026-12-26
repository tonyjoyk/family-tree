import { installBrowserMock } from './mockServer';

/**
 * EXPO_PUBLIC_MOCK_API=1 (local runs and screenshots only): answer /api/* in
 * the page from an in-memory server kept in localStorage. Never set it for a
 * deploy.
 */
if (process.env.EXPO_PUBLIC_MOCK_API === '1') installBrowserMock();
