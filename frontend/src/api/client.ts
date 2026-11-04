const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '/api/v1';

export function getAuthToken(): string | null {
  return localStorage.getItem('revcast_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('revcast_token', token);
}

export function clearAuthToken() {
  localStorage.removeItem('revcast_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed: ${res.status}`;
    try {
      const errData = await res.json();
      errMsg = errData.detail || errMsg;
    } catch (e) {
      // ignore
    }
    throw new Error(errMsg);
  }

  return res.json();
}

export const api = {
  // Auth
  register: (data: { email: string; password: string }) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request<any>('/auth/me'),

  // Demo Datasets
  getDemoDatasets: () => request<any[]>('/demo-datasets'),
  loadDemoDataset: (key: string) => request<any>(`/demo-datasets/${key}/load`, { method: 'POST' }),

  // Datasets
  uploadDataset: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<any>('/datasets', { method: 'POST', body: formData });
  },
  getDatasets: () => request<any[]>('/datasets'),
  getDataset: (id: string) => request<any>(`/datasets/${id}`),
  updateMapping: (id: string, data: any) => request<any>(`/datasets/${id}/mapping`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteDataset: (id: string) => request<any>(`/datasets/${id}`, { method: 'DELETE' }),

  // Forecasts & Jobs
  createForecast: (datasetId: string, data: { horizon: number; models: string[]; series_id?: string }) =>
    request<any>(`/datasets/${datasetId}/forecast`, { method: 'POST', body: JSON.stringify(data) }),
  getJob: (id: string) => request<any>(`/jobs/${id}`),
  getForecastByJob: (jobId: string) => request<{ id: string }>(`/forecasts/by-job/${jobId}`),
  getForecast: (id: string) => request<any>(`/forecasts/${id}`),
  runScenario: (forecastId: string, driver_changes: Record<string, number[]>) =>
    request<any>(`/forecasts/${forecastId}/scenario`, { method: 'POST', body: JSON.stringify({ driver_changes }) }),
  getNarrative: (forecastId: string) => request<any>(`/forecasts/${forecastId}/explain`, { method: 'POST' }),

  // Model X-Ray
  getXRay: (forecastId: string) => request<any>(`/forecasts/${forecastId}/xray`),
  getTrainingTrace: (forecastId: string) => request<any>(`/forecasts/${forecastId}/training-trace`),
  getTransfer: (forecastId: string) => request<any>(`/forecasts/${forecastId}/transfer`),
  getGlossary: () => request<any>('/glossary'),
  
  // File Exports (PDF / CSV)
  downloadReportPdf: async (forecastId: string): Promise<Blob> => {
    const token = getAuthToken();
    const headers = new Headers();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    const res = await fetch(`${API_BASE}/forecasts/${forecastId}/report.pdf${query}`, {
      headers,
    });
    if (!res.ok) {
      let errMsg = `Failed to generate PDF (${res.status})`;
      try {
        const err = await res.json();
        errMsg = err.detail || errMsg;
      } catch (e) {
        // ignore
      }
      throw new Error(errMsg);
    }
    return res.blob();
  },

  downloadForecastCsv: async (forecastId: string): Promise<Blob> => {
    const token = getAuthToken();
    const headers = new Headers();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    const res = await fetch(`${API_BASE}/forecasts/${forecastId}/export.csv${query}`, {
      headers,
    });
    if (!res.ok) {
      let errMsg = `Failed to generate CSV (${res.status})`;
      try {
        const err = await res.json();
        errMsg = err.detail || errMsg;
      } catch (e) {
        // ignore
      }
      throw new Error(errMsg);
    }
    return res.blob();
  },

  // Static demo fallback for landing page teaser
  getStaticDemoXRay: async () => {
    const res = await fetch('/demo-xray.json');
    return res.json();
  }
};
