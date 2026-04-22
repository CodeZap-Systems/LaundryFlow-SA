const axios = require('axios');

/**
 * Sage 100 API Client
 * Provides authenticated HTTP client for all Sage API calls
 */

const SAGE_BASE_URL = process.env.SAGE_BASE_URL || 'https://api.columbus.sage.com';

/**
 * Build authorization header for Sage API
 * Uses Basic Authentication with API key
 */
function buildAuthHeader() {
  const username = process.env.SAGE_USERNAME || '';
  const password = process.env.SAGE_PASSWORD || '';
  
  if (!username || !password) {
    throw new Error('SAGE_USERNAME and SAGE_PASSWORD environment variables are required');
  }

  const credentials = Buffer.from(`${username}:${password}`).toString('base64');
  return `Basic ${credentials}`;
}

/**
 * Create Sage API client instance
 */
const sageClient = axios.create({
  baseURL: SAGE_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

/**
 * Add interceptor to inject auth header and company ID
 */
sageClient.interceptors.request.use((config) => {
  // Add authentication
  config.headers.Authorization = buildAuthHeader();
  
  // Add company ID header (if required by Sage API)
  if (process.env.SAGE_COMPANY_ID) {
    config.headers['X-Company-ID'] = process.env.SAGE_COMPANY_ID;
  }

  return config;
});

/**
 * Handle errors consistently
 */
sageClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error('Sage API Error:', {
        status: error.response.status,
        data: error.response.data,
      });
    } else {
      console.error('Sage API Error:', error.message);
    }
    throw error;
  }
);

module.exports = sageClient;
