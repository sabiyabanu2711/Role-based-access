export const TOKEN_STORAGE_KEY = 'rbac_auth_token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || `Request failed (${response.status})`, response.status);
  }

  return data;
}

export const authApi = {
  register(payload) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me() {
    return request('/auth/me');
  },
};

export const userApi = {
  updateProfile(payload) {
    return request('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  listNotes() {
    return request('/users/notes');
  },
  createNote(payload) {
    return request('/users/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deleteNote(id) {
    return request(`/users/notes/${id}`, {
      method: 'DELETE',
    });
  },
};

export const adminApi = {
  getOverview() {
    return request('/admin/overview');
  },
  updateRole(id, role) {
    return request(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },
  updateStatus(id, isActive) {
    return request(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },
  deleteUser(id) {
    return request(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  },
};
