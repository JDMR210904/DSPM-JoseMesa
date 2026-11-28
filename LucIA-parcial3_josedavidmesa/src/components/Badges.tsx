import { IonIcon } from '@ionic/react';
import { ESTADOS, Estado, getCategoria, getSeveridad } from '../config/catalog';

export const EstadoBadge: React.FC<{ estado: Estado }> = ({ estado }) => {
  const e = ESTADOS[estado];
  return (
    <span className="chip" style={{ background: e.soft, color: e.color }}>
      <span className="dot" style={{ background: e.color }} /> {e.label}
    </span>
  );
};

export const CategoriaBadge: React.FC<{ categoria: string }> = ({ categoria }) => {
  const c = getCategoria(categoria);
  return (
    <span className="chip" style={{ background: c.soft, color: c.color }}>
      <IonIcon icon={c.icon} /> {c.id}
    </span>
  );
};

export const SeveridadBadge: React.FC<{ severidad: string }> = ({ severidad }) => {
  const s = getSeveridad(severidad);
  return (
    <span className="chip" style={{ background: 'var(--surface-2)', color: s.color, border: '1px solid var(--border)' }}>
      Severidad {s.label.toLowerCase()}
    </span>
  );
};
