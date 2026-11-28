import { getCategoria, getSeveridad, getTipo, Estado } from '../config/catalog';

export interface Factor {
  label: string;
  detalle: string;
}

export interface Estimacion {
  horas: number;
  factores: Factor[];
}

const redondear = (h: number) => Math.max(1, Math.round(h * 2) / 2);

// ── Estimación del tiempo de corrección ──
// tiempo = base del tipo de daño × severidad × clima × carga de trabajo
export function estimarTiempo(params: {
  categoria: string;
  tipo: string;
  severidad: string;
  humedad: number | null;
  abiertosEnCategoria: number;
}): Estimacion {
  const tipo = getTipo(params.categoria, params.tipo);
  const sev = getSeveridad(params.severidad);
  const factores: Factor[] = [{ label: tipo.label, detalle: `Base ${formatHoras(tipo.horasBase)}` }];

  let horas = tipo.horasBase * sev.factor;
  factores.push({
    label: `Severidad ${sev.label.toLowerCase()}`,
    detalle: sev.factor < 1 ? 'Prioridad alta: se atiende antes' : sev.factor > 1 ? 'Baja prioridad' : 'Prioridad normal',
  });

  if (tipo.exterior && params.humedad != null && params.humedad >= 85) {
    horas *= 1.25;
    factores.push({ label: 'Clima húmedo', detalle: `${Math.round(params.humedad)} % de humedad · +25 %` });
  }

  const extra = Math.min(0.5, Math.max(0, params.abiertosEnCategoria - 2) * 0.1);
  if (extra > 0) {
    horas *= 1 + extra;
    factores.push({
      label: 'Carga de trabajo',
      detalle: `${params.abiertosEnCategoria} casos abiertos de ${getCategoria(params.categoria).id.toLowerCase()} · +${Math.round(extra * 100)} %`,
    });
  }

  return { horas: redondear(horas), factores };
}

export function formatHoras(h: number): string {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 24) {
    const r = Math.round(h * 10) / 10;
    return `${Number.isInteger(r) ? r : r.toFixed(1)} h`;
  }
  const total = Math.round(h); // primero se redondea, así nunca sale "2 d 24 h"
  const d = Math.floor(total / 24);
  const r = total % 24;
  return r ? `${d} d ${r} h` : `${d} d`;
}

export interface Restante {
  texto: string;
  vencido: boolean;
  progreso: number; // 0..1 del tiempo consumido
}

// Cuánto falta para la fecha límite (se recalcula en vivo)
export function tiempoRestante(r: {
  created_at: string;
  fecha_limite: string;
  estado: Estado;
  resuelto_at: string | null;
  horas_estimadas: number;
}, ahora = Date.now()): Restante {
  const inicio = new Date(r.created_at).getTime();
  const limite = new Date(r.fecha_limite).getTime();
  const total = Math.max(1, limite - inicio);

  if (r.estado === 'resuelto') {
    const fin = r.resuelto_at ? new Date(r.resuelto_at).getTime() : ahora;
    const tardo = (fin - inicio) / 3600000;
    const aTiempo = fin <= limite;
    return {
      texto: `Resuelto en ${formatHoras(tardo)} ${aTiempo ? '· a tiempo' : '· con retraso'}`,
      vencido: !aTiempo,
      progreso: 1,
    };
  }

  const falta = (limite - ahora) / 3600000;
  if (falta <= 0) return { texto: `Atrasado ${formatHoras(-falta)}`, vencido: true, progreso: 1 };
  return { texto: `Faltan ${formatHoras(falta)}`, vencido: false, progreso: Math.min(1, (ahora - inicio) / total) };
}

export const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });