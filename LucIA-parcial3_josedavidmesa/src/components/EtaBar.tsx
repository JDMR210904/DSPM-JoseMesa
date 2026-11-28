import { IonIcon } from '@ionic/react';
import { timeOutline, warningOutline } from 'ionicons/icons';
import type { Reporte } from '../context/ReportsContext';
import useNow from '../hooks/useNow';
import { formatHoras, tiempoRestante } from '../utils/sla';

// Cuenta regresiva hasta la fecha límite de corrección
const EtaBar: React.FC<{ reporte: Reporte; compact?: boolean }> = ({ reporte, compact }) => {
  const now = useNow();
  const r = tiempoRestante(reporte, now);
  const color = reporte.estado === 'resuelto' ? 'var(--sage)' : r.vencido ? 'var(--terra)' : r.progreso > 0.75 ? 'var(--amber)' : 'var(--primary)';
  return (
    <div>
      <div className="row between small" style={{ marginBottom: 6 }}>
        <span className="row" style={{ gap: 6, fontWeight: 700, color }}>
          <IonIcon icon={r.vencido && reporte.estado !== 'resuelto' ? warningOutline : timeOutline} /> {r.texto}
        </span>
        {!compact && <span className="muted">Estimado {formatHoras(reporte.horas_estimadas)}</span>}
      </div>
      <div className="bar"><span style={{ width: `${Math.round(r.progreso * 100)}%`, background: color }} /></div>
    </div>
  );
};

export default EtaBar;
