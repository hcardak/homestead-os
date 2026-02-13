type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestConfig {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(url: string, config: RequestConfig = {}): Promise<T> {
  const { method = "GET", headers = {}, body } = config;

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new ApiError(response.status, `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export const api = {
  get: <T>(url: string, headers?: Record<string, string>) =>
    request<T>(url, { method: "GET", headers }),

  post: <T>(url: string, body: unknown, headers?: Record<string, string>) =>
    request<T>(url, { method: "POST", body, headers }),

  put: <T>(url: string, body: unknown, headers?: Record<string, string>) =>
    request<T>(url, { method: "PUT", body, headers }),

  patch: <T>(url: string, body: unknown, headers?: Record<string, string>) =>
    request<T>(url, { method: "PATCH", body, headers }),

  delete: <T>(url: string, headers?: Record<string, string>) =>
    request<T>(url, { method: "DELETE", headers }),
};

export { ApiError };
