import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v1';

// Helper to get or generate persistent guest ID for guest cart architecture
export function getOrCreateGuestId(): string {
  if (typeof window === 'undefined') return 'guest-session-ssr';
  let guestId = localStorage.getItem('aura_guest_id');
  if (!guestId) {
    guestId = 'guest_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    localStorage.setItem('aura_guest_id', guestId);
  }
  return guestId;
}

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach x-guest-id header automatically
apiClient.interceptors.request.use((config) => {
  const guestId = getOrCreateGuestId();
  if (guestId && config.headers) {
    config.headers['x-guest-id'] = guestId;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Standardize error messaging
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to connect to the backend server';
    return Promise.reject(new Error(message));
  }
);
