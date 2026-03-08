const DEFAULT_HEADERS = {
  'ngrok-skip-browser-warning': 'true',
  'Content-Type': 'application/json',
};

export async function httpGet<T = any>(url: string, customHeaders: Record<string, string> = {}): Promise<T> {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      ...DEFAULT_HEADERS,
      ...customHeaders,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP GET request failed: ${response.statusText}`);
  }

  return response.json();
}

export async function httpPost<T = any>(
  url: string,
  body?: any,
  customHeaders: Record<string, string> = {}
): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...DEFAULT_HEADERS,
      ...customHeaders,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`HTTP POST request failed: ${response.statusText}`);
  }

  return response.json();
}

export async function httpPut<T = any>(
  url: string,
  body?: any,
  customHeaders: Record<string, string> = {}
): Promise<T> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      ...DEFAULT_HEADERS,
      ...customHeaders,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`HTTP PUT request failed: ${response.statusText}`);
  }

  return response.json();
}

export async function httpDelete<T = any>(
  url: string,
  customHeaders: Record<string, string> = {}
): Promise<T> {
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      ...DEFAULT_HEADERS,
      ...customHeaders,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP DELETE request failed: ${response.statusText}`);
  }

  return response.json();
}
