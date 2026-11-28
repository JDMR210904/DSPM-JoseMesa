import { IonIcon } from '@ionic/react';
import { batteryDeadOutline, cloudOfflineOutline, flashOutline, informationCircleOutline, pauseCircleOutline, playCircleOutline, saveOutline } from 'ionicons/icons';
import { Alerta, TipoAlerta } from '../context/TrackerContext';
import { formatClock } from '../utils/geo';

const ICON: Record<TipoAlerta, [string, string]> = {
  inicio: [playCircleOutline, 'var(--teal)'],
  fin: [saveOutline, 'var(--blue)'],
  quieto: [pauseCircleOutline, 'var(--amber)'],
  rapido: [flashOutline, 'var(--amber)'],
  red: [cloudOfflineOutline, 'var(--red)'],
  bateria: [batteryDeadOutline, 'var(--red)'],
  info: [informationCircleOutline, 'var(--text-2)'],
};

// g. Registro de las notificaciones inteligentes
const AlertFeed: React.FC<{ alertas: Alerta[]; max?: number }> = ({ alertas, max = 4 }) => {
  if (!alertas.length) return <div className="small muted">Aún no hay alertas. Inicia un recorrido para ver las notificaciones inteligentes.</div>;
  return (
    <div className="feed">
      {alertas.slice(0, max).map((a) => (
        <div key={a.id} className="feed-item">
          <IonIcon icon={ICON[a.tipo][0]} style={{ color: ICON[a.tipo][1] }} />
          <span>{a.texto}</span>
          <time>{formatClock(a.t)}</time>
        </div>
      ))}
    </div>
  );
};

export default AlertFeed;
