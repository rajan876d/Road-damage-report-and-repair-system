const readResponse = async (response) => {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
};

export const createFacilityRequest = async (request) =>
  readResponse(
    await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(request),
    }),
  );

export const getMyRequests = async () =>
  readResponse(
    await fetch("/api/requests/my", {
      credentials: "include",
    }),
  );

export const deleteMyRequest = async (requestId) =>
  readResponse(
    await fetch(`/api/requests/${requestId}`, {
      method: "DELETE",
      credentials: "include",
    }),
  );

export const getPendingRequests = async () =>
  readResponse(
    await fetch("/api/requests/pending", {
      credentials: "include",
    }),
  );

export const getActiveRequests = async () =>
  readResponse(
    await fetch("/api/requests/active", {
      credentials: "include",
    }),
  );

export const getCompletedFacilityRequests = async () =>
  readResponse(
    await fetch("/api/requests/completed", {
      credentials: "include",
    }),
  );

export const getRequestHotspots = async () =>
  readResponse(
    await fetch("/api/requests/hotspots", {
      credentials: "include",
    }),
  );

export const reviewFacilityRequest = async (requestId, status, adminNote = "") =>
  readResponse(
    await fetch(`/api/requests/${requestId}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status, adminNote }),
    }),
  );

export const updateFacilityRequestStatus = async (requestId, status, completionNote = "", image = null) => {
  const formData = new FormData();
  formData.append("status", status);
  formData.append("completionNote", completionNote);
  if (image) formData.append("photo", image);

  return readResponse(
    await fetch(`/api/requests/${requestId}/status`, {
      method: "PATCH",
      credentials: "include",
      body: formData,
    }),
  );
};
