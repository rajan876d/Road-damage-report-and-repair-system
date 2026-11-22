const readResponse = async (response) => {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
};

export const getPriorityList = async () =>
  readResponse(await fetch("/api/issues/priority", { credentials: "include" }));

export const getCompletedIssues = async () =>
  readResponse(await fetch("/api/issues/completed", { credentials: "include" }));

export const updateIssueStatus = async (
  issueId,
  status,
  rejectionReason = "",
  completionPhoto = "",
  repairNote = "",
) =>
  readResponse(
    await fetch(`/api/issues/${issueId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status, rejectionReason, completionPhoto, repairNote }),
    }),
  );

export const getMyReports = async () =>
  readResponse(await fetch("/api/issues/mine", { credentials: "include" }));

export const deleteMyReport = async (issueId) =>
  readResponse(
    await fetch(`/api/issues/${issueId}`, {
      method: "DELETE",
      credentials: "include",
    }),
  );

export const getReportedLocations = async () =>
  readResponse(await fetch("/api/issues/locations", { credentials: "include" }));

export const submitIssueFeedback = async (issueId, comment) =>
  readResponse(
    await fetch(`/api/issues/${issueId}/feedback`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ comment }),
    }),
  );

export const uploadRoadPhoto = async (file) => {
  const formData = new FormData();
  formData.append("photo", file);

  return readResponse(
    await fetch("/api/issues/photo", {
      method: "POST",
      credentials: "include",
      body: formData,
    }),
  );
};

export const createRoadReport = async (report) =>
  readResponse(
    await fetch("/api/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ...report,
        location: {
          lat: Number(report.location.lat),
          lng: Number(report.location.lng),
        },
      }),
    }),
  );
