/**
 * Configuration helper to access environment variables safely in the browser.
 * In Vite, variables are accessed via import.meta.env.
 */

export const config = {
  AURA_AUTH_URL: import.meta.env.VITE_AURA_AUTH_URL || 'http://localhost:3000',
  CLIENT_ID: import.meta.env.VITE_CLIENT_ID || '',
  CLIENT_SECRET: import.meta.env.VITE_CLIENT_SECRET || '',
  REDIRECT_URI: import.meta.env.VITE_REDIRECT_URI || 'http://localhost:3001/callback',
  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
};
