const authRequest = async (action, credentials) => {
  const response = await fetch(`/api/auth/${action}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(credentials),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Authentication request failed.");
  }

  return data;
};

export const loginUser = (credentials) => authRequest("login", credentials);

export const registerUser = (credentials) => authRequest("register", credentials);

export const getCurrentUser = async () => {
  const response = await fetch("/api/auth/me", {
    credentials: "include",
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load your account.");
  }

  return data;
};

const authenticatedRequest = async (path, body) => {
  const response = await fetch(`/api/auth/me/${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
};

export const updateProfile = (profile) => authenticatedRequest("profile", profile);

export const updatePassword = (passwords) => authenticatedRequest("password", passwords);

export const logoutUser = async () => {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to sign out.");
  }
};
