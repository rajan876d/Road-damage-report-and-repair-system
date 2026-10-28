const readResponse = async (response) => {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
};

export const getAdminUsers = async () =>
  readResponse(await fetch("/api/auth/users", { credentials: "include" }));

export const deleteAdminUser = async (userId) =>
  readResponse(
    await fetch(`/api/auth/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
      credentials: "include",
    }),
  );
