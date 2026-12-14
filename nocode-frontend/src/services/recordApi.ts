

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

export interface AppRecord {
  id: number;
  data: Record<string, unknown>;
}

export interface RecordRequest {
  data: Record<string, unknown>;
}


async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const responseText = await response.text();

    let message = `Request failed with status ${response.status}`;

    if (responseText) {
      try {
        const errorData = JSON.parse(responseText);

        if (typeof errorData.error === "string") {
          message = errorData.error;
        } else if (typeof errorData.message === "string") {
          message = errorData.message;
        } else {
          message = responseText;
        }
      } catch {
        message = responseText;
      }
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}


export async function getRecords(
  applicationId: number,
  entityId: number,
): Promise<AppRecord[]> {
  const response = await fetch(
    `${API_BASE_URL}/applications/${applicationId}/entities/${entityId}/records`,
  );

  return handleResponse<AppRecord[]>(response);
}

export async function getRecord(
  applicationId: number,
  entityId: number,
  recordId: number,
): Promise<AppRecord> {
  const response = await fetch(
    `${API_BASE_URL}/applications/${applicationId}/entities/${entityId}/records/${recordId}`,
  );

  return handleResponse<AppRecord>(response);
}

export async function createRecord(
  applicationId: number,
  entityId: number,
  request: RecordRequest,
): Promise<AppRecord> {
  const response = await fetch(
    `${API_BASE_URL}/applications/${applicationId}/entities/${entityId}/records`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    },
  );

  return handleResponse<AppRecord>(response);
}

export async function updateRecord(
  applicationId: number,
  entityId: number,
  recordId: number,
  request: RecordRequest,
): Promise<AppRecord> {
  const response = await fetch(
    `${API_BASE_URL}/applications/${applicationId}/entities/${entityId}/records/${recordId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    },
  );

  return handleResponse<AppRecord>(response);
}

export async function deleteRecord(
  applicationId: number,
  entityId: number,
  recordId: number,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/applications/${applicationId}/entities/${entityId}/records/${recordId}`,
    {
      method: "DELETE",
    },
  );

  await handleResponse<void>(response);
}