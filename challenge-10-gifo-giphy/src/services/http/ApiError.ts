// Error uniforme para los dos clientes (Axios y Fetch)
export class ApiError extends Error {
  status: number | null;
  cancelado: boolean;
  constructor(mensaje: string, status: number | null = null, cancelado = false) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.cancelado = cancelado;
  }
}

// Traduce el código HTTP a un mensaje claro
export function mensajePorStatus(status: number | null): string {
  if (status === null) return 'Sin conexión o el servidor no respondió.';
  const m: Record<number, string> = {
    400: 'Solicitud inválida (400).',
    401: 'API key inválida (401). Revisa VITE_GIPHY_API_KEY en el archivo .env.',
    403: 'Acceso denegado (403). Tu API key no tiene permiso.',
    404: 'No encontrado (404).',
    414: 'La búsqueda es demasiado larga (414).',
    429: 'Demasiadas solicitudes (429). Espera un momento e intenta de nuevo.',
  };
  if (m[status]) return m[status];
  if (status >= 500) return `Error del servidor de GIPHY (${status}). Intenta más tarde.`;
  return `Error ${status}.`;
}
