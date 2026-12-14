export const API_BASE_URL = 'http://localhost:5050';

export const API_ENDPOINTS = {
  login: `${API_BASE_URL}/api/auth/login`,
  events: `${API_BASE_URL}/api/events`,
  availableEvents: `${API_BASE_URL}/api/v2/events`,
  myRegistrations: `${API_BASE_URL}/api/students/me/registrations`,
  registrations: (eventId: number) =>
    `${API_BASE_URL}/api/events/${eventId}/registrations`,
} as const;
