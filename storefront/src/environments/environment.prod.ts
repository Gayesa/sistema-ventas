declare global {
  interface Window {
    __env?: {
      apiUrl?: string;
    };
  }
}

export const environment = {
  production: true,
  // Uses runtime window.__env.apiUrl if provided, otherwise Nginx /api reverse-proxy
  get apiUrl(): string {
    if (typeof window !== 'undefined' && window.__env?.apiUrl) {
      return window.__env.apiUrl.replace(/\/+$/, '');
    }
    return '/api';
  },
};
