const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || 'Request failed');
  }

  return payload;
}

export function createApplication(application) {
  return request('/applications', {
    method: 'POST',
    body: JSON.stringify(application)
  });
}

export function loginUser(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  });
}

export function listApplications() {
  return request('/applications');
}

export function checkEligibility(applicationId) {
  return request(`/applications/${applicationId}/check-eligibility`, {
    method: 'POST'
  });
}

export function getAcknowledgement(applicationId, email) {
  const params = new URLSearchParams({ email });
  return request(`/applications/${applicationId}/acknowledgement?${params.toString()}`);
}
