import { IonContent, IonIcon, IonPage, IonSpinner, useIonViewDidEnter } from '@ionic/react';
import { alertCircleOutline, keyOutline, locateOutline, navigateOutline, searchOutline } from 'ionicons/icons';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Marker } from 'react-leaflet';
import TrackMap, { placeIcon } from '../components/TrackMap';
import { OPENCAGE_KEY } from '../config';
import { useTracker } from '../context/TrackerContext';
import { Lugar, lugaresCercanos } from '../services/opencage';
import { formatDistance } from '../utils/geo';

const CATEGORIAS = [
  { q: 'restaurante', label: 'Restaurantes', e: '🍽️' },
  { q: 'cafe', label: 'Cafés', e: '☕' },
  { q: 'farmacia', label: 'Farmacias', e: '💊' },
  { q: 'hospital', label: 'Hospitales', e: '🏥' },
  { q: 'supermercado', label: 'Supermercados', e: '🛒' },
  { q: 'banco', label: 'Bancos', e: '🏦' },
  { q: 'estacion de servicio', label: 'Gasolineras', e: '⛽' },
  { q: 'parque', label: 'Parques', e: '🌳' },
  { q: 'universidad', label: 'Universidades', e: '🎓' },
];

// h. Lugares cercanos con la API de OpenCage
const PlacesPage: React.FC = () => {
  const t = useTracker();
  const [consulta, setConsulta] = useState('');
  const [activa, setActiva] = useState<string | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sel, setSel] = useState<Lugar | null>(null);
  const [resizeKey, setResizeKey] = useState(0);
  const abort = useRef<AbortController | null>(null);
  useIonViewDidEnter(() => setResizeKey((k) => k + 1));
  useEffect(() => () => abort.current?.abort(), []);

  const buscar = async (q: string) => {
    if (!t.fix || !q.trim()) return;
    abort.current?.abort(); // cancela la búsqueda anterior
    const ctrl = new AbortController();
    abort.current = ctrl;
    setActiva(q);
    setCargando(true);
    setError(null);
    setSel(null);
    try {
      const r = await lugaresCercanos(q.trim(), t.fix.lat, t.fix.lng, t.direccion?.codigoPais, ctrl.signal);
      if (!ctrl.signal.aborted) setLugares(r);
    } catch (e: any) {
      if (!ctrl.signal.aborted) setError(e?.message ?? 'No se pudo consultar OpenCage');
    } finally {
      if (!ctrl.signal.aborted) setCargando(false);
    }
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    buscar(consulta);
  };

  const centro: [number, number] | null = sel ? [sel.lat, sel.lng] : t.fix ? [t.fix.lat, t.fix.lng] : null;

  return (
    <IonPage>
      <IonContent>
        <div className="page">
          <div className="eyebrow">OpenCage Geocoding API</div>
          <h1 className="h1">Lugares cercanos</h1>

          {!OPENCAGE_KEY && (
            <div className="alert warn mt-12"><IonIcon icon={keyOutline} /><span className="grow">Falta la API key. Crea una gratis en <b>opencagedata.com</b> y ponla en <code>VITE_OPENCAGE_KEY</code> del archivo <code>.env</code>; luego reinicia <code>npm run dev</code>.</span></div>
          )}

          {!t.fix ? (
            <div className="card pad mt-16 stack" style={{ textAlign: 'center' }}>
              <span className="t2">Necesitamos tu ubicación para buscar alrededor.</span>
              <button className="btn btn-primary block" onClick={t.ubicarme} disabled={t.localizando}>{t.localizando ? <IonSpinner name="crescent" /> : <><IonIcon icon={locateOutline} /> Ubicarme</>}</button>
              {t.errorUbicacion && <div className="alert error"><IonIcon icon={alertCircleOutline} />{t.errorUbicacion}</div>}
            </div>
          ) : (
            <>
              <div className="small muted mt-8">Cerca de: {t.direccion?.calle || t.direccion?.barrio || `${t.fix.lat.toFixed(4)}, ${t.fix.lng.toFixed(4)}`}{t.direccion?.ciudad ? `, ${t.direccion.ciudad}` : ''}</div>
              <form className="row mt-12" onSubmit={enviar}>
                <div className="row card" style={{ flex: 1, minWidth: 0, height: 48, padding: '0 12px' }}>
                  <IonIcon icon={searchOutline} className="muted" />
                  <input value={consulta} onChange={(e) => setConsulta(e.target.value)} placeholder="Buscar (ej. panadería)" style={{ flex: 1, background: 'transparent', border: 0, outline: 0, color: 'var(--text)', font: '500 15px var(--font)', minWidth: 0 }} />
                </div>
                <button className="btn btn-primary" type="submit" disabled={!consulta.trim() || !t.red.connected}>Buscar</button>
              </form>
              <div className="scroll-x mt-12">
                {CATEGORIAS.map((c) => (
                  <button key={c.q} className={`pill ${activa === c.q ? 'on' : ''}`} onClick={() => { setConsulta(''); buscar(c.q); }} disabled={!t.red.connected}>{c.e} {c.label}</button>
                ))}
              </div>
              {!t.red.connected && <div className="alert warn mt-12">Sin conexión: no se pueden buscar lugares.</div>}

              <div className="mt-12">
                <TrackMap centro={centro} yo={t.fix} resizeKey={resizeKey} inline zoom={15}>
                  {lugares.map((l, i) => (
                    <Marker key={l.id} position={[l.lat, l.lng]} icon={placeIcon(i + 1)} eventHandlers={{ click: () => setSel(l) }} />
                  ))}
                </TrackMap>
              </div>

              {cargando && <div className="row small muted mt-12"><IonSpinner name="dots" /> Consultando OpenCage…</div>}
              {error && (
                <div className="alert error mt-12"><IonIcon icon={alertCircleOutline} /><span className="grow">{error}</span>{activa && <button className="btn btn-ghost btn-sm" onClick={() => buscar(activa)}>Reintentar</button>}</div>
              )}
              {!cargando && !error && activa && lugares.length === 0 && <div className="empty"><p>No se encontraron resultados para “{activa}” a menos de 5 km.</p></div>}

              <div className="stack mt-12" style={{ gap: 8 }}>
                {lugares.map((l, i) => (
                  <div key={l.id} className={`card place-item ${sel?.id === l.id ? 'on' : ''}`} onClick={() => setSel(l)} role="button">
                    <div className="num">{i + 1}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{l.nombre}</div>
                      <div className="small t2" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.direccion}</div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, color: 'var(--violet)' }}>{formatDistance(l.distancia)}</div>
                      <a className="small" style={{ color: 'var(--teal)' }} href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                        <IonIcon icon={navigateOutline} /> Ir
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default PlacesPage;
