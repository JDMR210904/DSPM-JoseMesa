import { IonContent, IonIcon, IonPage, IonSpinner, useIonViewDidEnter } from '@ionic/react';
import { alertCircleOutline, cloudOfflineOutline, locateOutline, locationOutline, play, refreshOutline, stop } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import AlertFeed from '../components/AlertFeed';
import Brand from '../components/Brand';
import StatusChips from '../components/StatusChips';
import TrackMap from '../components/TrackMap';
import { CONFIG, DEMO_MODE } from '../config';
import { useTracker } from '../context/TrackerContext';
import { formatDistance, formatDuration } from '../utils/geo';

// Pantalla principal: mapa, dirección, sensores y control del rastreo
const MapPage: React.FC = () => {
  const t = useTracker();
  const [resizeKey, setResizeKey] = useState(0);
  const [verAlertas, setVerAlertas] = useState(true);
  useIonViewDidEnter(() => setResizeKey((k) => k + 1));

  const ruta = useMemo(() => t.puntos.map((p) => [p.lat, p.lng] as [number, number]), [t.puntos]);
  const centro: [number, number] | null = t.fix ? [t.fix.lat, t.fix.lng] : null;
  const duracion = t.inicio ? t.ahora - t.inicio : 0;

  return (
    <IonPage>
      <IonContent scrollY={false}>
        <TrackMap centro={centro} yo={t.fix} rastreando={t.rastreando} ruta={ruta} resizeKey={resizeKey} />

        <div slot="fixed" className="overlay">
          <div className="top">
            <div className="glass" style={{ padding: '10px 12px' }}>
              <div className="row between"><Brand />{t.rastreando && <span className="chip warn"><span className="rec-dot" style={{ background: 'var(--amber)' }} /> Rastreando</span>}</div>
              <div className="mt-8"><StatusChips /></div>
            </div>

            {/* a. Dirección actual: solo con conexión */}
            {!t.red.connected ? (
              <div className="alert warn glass"><IonIcon icon={cloudOfflineOutline} /><span className="grow">Sin conexión: el mapa y la dirección no se pueden actualizar. El GPS sigue registrando tu recorrido.</span></div>
            ) : t.errorUbicacion ? (
              <div className="alert error glass"><IonIcon icon={alertCircleOutline} /><span className="grow">{t.errorUbicacion}</span><button className="btn btn-ghost btn-sm" onClick={t.ubicarme}>Reintentar</button></div>
            ) : t.fix ? (
              <div className="glass row" style={{ padding: '10px 12px', alignItems: 'flex-start' }}>
                <IonIcon icon={locationOutline} style={{ color: 'var(--teal)', fontSize: 20, flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  {t.cargandoDireccion ? (
                    <span className="row small muted"><IonSpinner name="dots" style={{ height: 16 }} /> Buscando dirección…</span>
                  ) : t.errorDireccion ? (
                    <span className="row between small" style={{ color: 'var(--red)' }}>{t.errorDireccion}<button className="btn btn-ghost btn-sm" onClick={() => t.fix && t.buscarDireccion(t.fix.lat, t.fix.lng, true)}><IonIcon icon={refreshOutline} /></button></span>
                  ) : (
                    <>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{t.direccion?.calle || t.direccion?.barrio || 'Tu ubicación'}</div>
                      <div className="small t2" style={{ lineHeight: 1.35 }}>{t.direccion?.texto}</div>
                    </>
                  )}
                  <div className="small muted mt-8 tnum">{t.fix.lat.toFixed(5)}, {t.fix.lng.toFixed(5)} · ±{Math.round(t.fix.acc)} m {t.direccion && `· ${t.direccion.fuente}`}</div>
                </div>
              </div>
            ) : (
              <div className="glass small t2" style={{ padding: '10px 12px' }}>Toca <b>Ubicarme</b> para ver tu dirección o <b>Iniciar</b> para registrar un recorrido.</div>
            )}
          </div>

          <div className="bottom">
            {t.rastreando && (
              <div className="glass grid-4" style={{ padding: 8 }}>
                <div className="stat"><div className="k">Tiempo</div><div className="v" style={{ fontSize: 15 }}>{formatDuration(duracion)}</div></div>
                <div className="stat"><div className="k">Distancia</div><div className="v" style={{ fontSize: 15 }}>{formatDistance(t.distancia)}</div></div>
                <div className="stat"><div className="k">Vel.</div><div className="v" style={{ fontSize: 15 }}>{t.fix?.kmh != null ? Math.round(t.fix.kmh) : 0}<small>km/h</small></div></div>
                <div className="stat"><div className="k">Puntos</div><div className="v" style={{ fontSize: 15 }}>{t.puntos.length}</div></div>
              </div>
            )}

            <div className="glass" style={{ padding: '10px 12px' }}>
              <button className="row between" style={{ background: 'none', border: 0, color: 'inherit', width: '100%', padding: 0, cursor: 'pointer' }} onClick={() => setVerAlertas((v) => !v)}>
                <span className="eyebrow">Notificaciones inteligentes</span>
                <span className="small muted">{verAlertas ? 'Ocultar' : `Ver (${t.alertas.length})`}</span>
              </button>
              {verAlertas && <div className="mt-8"><AlertFeed alertas={t.alertas} max={3} /></div>}
            </div>

            {DEMO_MODE && (
              <div className="glass demo">
                <div className="demo-title">Modo demo (PC)</div>
                <div className="row wrap" style={{ gap: 6 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => t.motion.simular(true)}>Me muevo</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => t.motion.simular(false)}>Quieto</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => t.simularPaso(20, 5)}>+20 m a pie</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => t.simularPaso(120, 40)}>+120 m a 40 km/h</button>
                </div>
              </div>
            )}

            <div className="row">
              <button className="icon-btn" style={{ width: 58, height: 58, borderRadius: 14 }} onClick={t.ubicarme} disabled={t.localizando} aria-label="Ubicarme">
                {t.localizando ? <IonSpinner name="crescent" /> : <IonIcon icon={locateOutline} />}
              </button>
              {t.rastreando ? (
                <button className="btn btn-danger track-btn" onClick={() => t.detener('Detenido por el usuario')}><span className="rec-dot" /><IonIcon icon={stop} /> Detener</button>
              ) : (
                <button className="btn btn-primary track-btn" onClick={() => t.iniciar('Iniciado por el usuario')}><IonIcon icon={play} /> Iniciar</button>
              )}
              <div className={`switch ${t.auto ? 'on' : ''}`} onClick={() => { t.motion.pedirPermiso(); t.setAuto(!t.auto); }} role="switch" aria-checked={t.auto}>
                <div className="knob" />
                <div><b>Auto</b><small>{CONFIG.MOVING_TO_START_S}s / {CONFIG.STILL_TO_STOP_S}s</small></div>
              </div>
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default MapPage;
