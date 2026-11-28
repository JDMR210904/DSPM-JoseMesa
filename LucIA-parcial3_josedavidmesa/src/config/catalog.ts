import { alertCircleOutline, constructOutline, ellipsisHorizontalCircleOutline } from 'ionicons/icons';

// ── Categorías (predefinidas por el enunciado) y tipos de daño con su tiempo base ──
export type Categoria = 'Obstáculo' | 'Infraestructura' | 'Otro';
export type Severidad = 'baja' | 'media' | 'alta';
export type Estado = 'pendiente' | 'en_proceso' | 'resuelto';

export interface TipoDano {
  id: string;
  label: string;
  horasBase: number; // tiempo típico de corrección con severidad media
  exterior: boolean; // si el clima húmedo lo retrasa
}

export interface CategoriaDef {
  id: Categoria;
  descripcion: string;
  color: string;
  soft: string;
  icon: string;
  tipos: TipoDano[];
}

export const CATEGORIAS: CategoriaDef[] = [
  {
    id: 'Obstáculo',
    descripcion: 'Algo bloquea el paso',
    color: '#B9855A',
    soft: '#F3E6D8',
    icon: alertCircleOutline,
    tipos: [
      { id: 'objeto', label: 'Objeto o escombros', horasBase: 4, exterior: true },
      { id: 'ramas', label: 'Árbol o ramas caídas', horasBase: 12, exterior: true },
      { id: 'sendero', label: 'Sendero bloqueado', horasBase: 24, exterior: true },
    ],
  },
  {
    id: 'Infraestructura',
    descripcion: 'Algo está dañado',
    color: '#6E5444',
    soft: '#E9DDD3',
    icon: constructOutline,
    tipos: [
      { id: 'luminaria', label: 'Luminaria dañada', horasBase: 48, exterior: false },
      { id: 'inundacion', label: 'Zona inundada o drenaje', horasBase: 24, exterior: true },
      { id: 'estructura', label: 'Piso, baranda o muro', horasBase: 72, exterior: false },
    ],
  },
  {
    id: 'Otro',
    descripcion: 'Cualquier otra situación',
    color: '#7E8F72',
    soft: '#E4E9DD',
    icon: ellipsisHorizontalCircleOutline,
    tipos: [
      { id: 'limpieza', label: 'Aseo o limpieza', horasBase: 8, exterior: false },
      { id: 'senalizacion', label: 'Señalización', horasBase: 24, exterior: false },
      { id: 'otro', label: 'Otro', horasBase: 48, exterior: false },
    ],
  },
];

export const SEVERIDADES: { id: Severidad; label: string; hint: string; factor: number; color: string }[] = [
  { id: 'baja', label: 'Baja', hint: 'No impide el paso', factor: 1.5, color: '#7E8F72' },
  { id: 'media', label: 'Media', hint: 'Incomoda o limita', factor: 1, color: '#C59A3E' },
  { id: 'alta', label: 'Alta', hint: 'Riesgo para personas', factor: 0.5, color: '#B4644E' },
];

export const ESTADOS: Record<Estado, { label: string; color: string; soft: string }> = {
  pendiente: { label: 'Pendiente', color: '#A8772F', soft: '#F4E9CF' },
  en_proceso: { label: 'En proceso', color: '#5E7A8C', soft: '#DFE7EC' },
  resuelto: { label: 'Resuelto', color: '#5F7352', soft: '#E1E8DA' },
};

export const getCategoria = (id: string) => CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[2];
export const getTipo = (cat: string, tipo: string) =>
  getCategoria(cat).tipos.find((t) => t.id === tipo) ?? getCategoria(cat).tipos[0];
export const getSeveridad = (id: string) => SEVERIDADES.find((s) => s.id === id) ?? SEVERIDADES[1];

// Centro inicial del mapa: campus UAO, Cali
export const CAMPUS_CENTER: [number, number] = [3.3536, -76.5225];
