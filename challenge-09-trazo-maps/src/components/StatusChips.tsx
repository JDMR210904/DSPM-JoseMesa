import { IonIcon } from '@ionic/react';
import { batteryChargingOutline, batteryDeadOutline, batteryFullOutline, batteryHalfOutline, cellularOutline, cloudOfflineOutline, pauseCircleOutline, walkOutline, wifiOutline } from 'ionicons/icons';
import { CONFIG } from '../config';
import { useTracker } from '../context/TrackerContext';

// Estado de los sensores: red, batería y movimiento
const StatusChips: React.FC = () => {
  const { red, bateria, motion } = useTracker();
  const nivel = bateria.nivel;
  const pct = nivel != null ? Math.round(nivel * 100) : null;
  const bajo = nivel != null && nivel <= CONFIG.LOW_BATTERY && !bateria.cargando;
  return (
    <div className="row wrap" style={{ gap: 6 }}>
      {red.connected ? (
        <span className="chip ok"><IonIcon icon={red.connectionType === 'cellular' ? cellularOutline : wifiOutline} />{red.connectionType === 'wifi' ? 'Wi-Fi' : red.connectionType === 'cellular' ? 'Datos móviles' : 'En línea'}</span>
      ) : (
        <span className="chip bad"><IonIcon icon={cloudOfflineOutline} />Sin conexión</span>
      )}
      <span className={`chip ${bajo ? 'bad' : bateria.cargando ? 'ok' : ''}`}>
        <IonIcon icon={bateria.cargando ? batteryChargingOutline : bajo ? batteryDeadOutline : pct != null && pct < 50 ? batteryHalfOutline : batteryFullOutline} />
        {pct != null ? `${pct} %` : 'Batería n/d'}
      </span>
      <span className={`chip ${motion.moviendo ? 'warn' : ''}`}>
        <IonIcon icon={motion.moviendo ? walkOutline : pauseCircleOutline} />
        {motion.moviendo ? 'En movimiento' : 'Quieto'}{!motion.disponible ? ' · sin sensor' : ''}
      </span>
    </div>
  );
};

export default StatusChips;
