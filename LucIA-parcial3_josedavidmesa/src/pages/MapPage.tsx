import { IonContent, IonIcon, IonPage, IonSpinner, useIonRouter, useIonViewDidEnter } from '@ionic/react';
import { addOutline, alertCircleOutline, locateOutline, refreshOutline } from 'ionicons/icons';
import { useCallback, useMemo, useState } from 'react';
import Brand from '../components/Brand';
import CampusMap from '../components/CampusMap';
import ReportDetail from '../components/ReportDetail';
import { CATEGORIAS } from '../config/catalog';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useReports } from '../context/ReportsContext';

// Pantalla principal: mapa del campus con todos los reportes
const MapPage: React.FC = () => {
  const { perfil } = useAuth();
  const loc = useLocation();
  const { reportes, loading, error, cargar, seleccionado, setSeleccionado } = useReports();
  const router = useIonRouter();
  const [resizeKey, setResizeKey] = useState(0);
  const [ocultas, setOcultas] = useState<string[]>([]);

  useIonViewDidEnter(() => setResizeKey((k) => k + 1));

  const visibles = useMemo(() => reportes.filter((r) => !ocultas.includes(r.categoria)), [reportes, ocultas]);
  const sel = reportes.find((r) => r.id === seleccionado) ?? null;
  const onSelect = useCallback((id: number) => setSeleccionado(id), [setSeleccionado]);
  const toggle = (c: string) => setOcultas((o) => (o.includes(c) ? o.filter((x) => x !== c) : [...o, c]));

  return (
    <IonPage>
      <IonContent scrollY={false}>
        <CampusMap reportes={visibles} coords={loc.coords} version={loc.version} seleccionado={sel} onSelect={onSelect} resizeKey={resizeKey} />

        <div slot="fixed" className="map-overlay">
          <div className="map-top">
            <div className="map-header">
              <Brand />
              <div className="row" style={{ gap: 8 }}>
                {loading && <IonSpinner name="crescent" style={{ width: 20, height: 20, color: 'var(--primary)' }} />}
                <div className="avatar" title={perfil?.nombre}>{(perfil?.nombre ?? '?').slice(0, 1).toUpperCase()}</div>
              </div>
            </div>

            {/* Clima del punto (Open-Meteo) */}
            {loc.coords && (
              <div className="weather">
                <IonIcon icon={locateOutline} style={{ fontSize: 20, color: 'var(--primary)' }} />
                {loc.cargandoClima ? (
                  <span className="row muted"><IonSpinner name="dots" style={{ height: 18 }} /> Consultando clima…</span>
                ) : loc.errorClima ? (
                  <span className="row" style={{ flex: 1, justifyContent: 'space-between', color: 'var(--terra)', fontWeight: 600 }}>
                    {loc.errorClima}
                    <button className="btn btn-soft btn-sm" onClick={loc.reintentarClima}><IonIcon icon={refreshOutline} /> Reintentar</button>
                  </span>
                ) : (
                  <>
                    <div className="w-item"><small>Temp.</small><b>{loc.clima?.temperatura.toFixed(1)} °C</b></div>
                    <div className="w-sep" />
                    <div className="w-item"><small>Humedad</small><b>{loc.clima?.humedad} %</b></div>
                    <div className="w-sep" />
                    <div className="w-item"><small>Elevación</small><b>{loc.elevacion != null ? `${Math.round(loc.elevacion)} m` : '—'}</b></div>
                  </>
                )}
              </div>
            )}

            {loc.errorUbicacion && (
              <div className="alert error card flat">
                <IonIcon icon={alertCircleOutline} />
                <span className="grow">{loc.errorUbicacion.mensaje}</span>
                <button className="btn btn-danger btn-sm" onClick={loc.ubicarme}>Reintentar</button>
              </div>
            )}
            {error && (
              <div className="alert error card flat">
                <IonIcon icon={alertCircleOutline} />
                <span className="grow">{error}</span>
                <button className="btn btn-danger btn-sm" onClick={cargar}>Reintentar</button>
              </div>
            )}

            <div className="legend">
              {CATEGORIAS.map((c) => {
                const n = reportes.filter((r) => r.categoria === c.id).length;
                return (
                  <button key={c.id} className={`chip ${ocultas.includes(c.id) ? 'off' : ''}`} onClick={() => toggle(c.id)}>
                    <span className="dot" style={{ background: c.color }} /> {c.id} · {n}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="map-bottom">
            <button className="btn btn-secondary" onClick={loc.ubicarme} disabled={loc.locating}>
              {loc.locating ? <IonSpinner name="crescent" /> : <><IonIcon icon={locateOutline} /> Ubicarme</>}
            </button>
            <button className="btn btn-primary" onClick={() => router.push('/nuevo-reporte', 'forward')}>
              <IonIcon icon={addOutline} /> Nuevo reporte
            </button>
          </div>

          {sel && (
            <>
              <div className="sheet-backdrop" onClick={() => setSeleccionado(null)} />
              <div className="sheet">
                <div className="grab" />
                <ReportDetail reporte={sel} onClose={() => setSeleccionado(null)} />
              </div>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default MapPage;
