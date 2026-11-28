import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent, IonSpinner, useIonViewWillEnter } from '@ionic/react';
import { closeOutline, codeSlashOutline, downloadOutline, footstepsOutline, mapOutline, trashOutline } from 'ionicons/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import TrackMap from '../components/TrackMap';
import { useToast } from '../components/Toast';
import { useTracker } from '../context/TrackerContext';
import { ArchivoDia, eliminarRecorrido, leerDia, listarDias, Recorrido } from '../services/tracksStore';
import { dayLabel, formatClock, formatDistance, formatDuration } from '../utils/geo';

// c. Historial: lee los archivos JSON (uno por día) y muestra los recorridos
const HistoryPage: React.FC = () => {
  const { ultimoGuardado } = useTracker();
  const toast = useToast();
  const [dias, setDias] = useState<ArchivoDia[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sel, setSel] = useState<{ dia: string; rec: Recorrido } | null>(null);
  const [verJson, setVerJson] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const nombres = await listarDias();
    setDias(await Promise.all(nombres.map(leerDia)));
    setCargando(false);
  }, []);

  useIonViewWillEnter(() => {
    cargar();
  });
  useEffect(() => {
    cargar();
  }, [ultimoGuardado, cargar]);

  const borrar = async () => {
    if (!sel) return;
    await eliminarRecorrido(sel.dia, sel.rec.id);
    setSel(null);
    toast('Recorrido eliminado');
    cargar();
  };

  const descargar = (archivo: ArchivoDia) => {
    const blob = new Blob([JSON.stringify(archivo, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `trazo-${archivo.dia}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const ruta = useMemo(() => (sel ? sel.rec.puntos.map((p) => [p.lat, p.lng] as [number, number]) : []), [sel]);
  const archivoSel = sel ? dias.find((d) => d.dia === sel.dia) : null;

  return (
    <IonPage>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={async (e) => { await cargar(); e.detail.complete(); }}><IonRefresherContent /></IonRefresher>
        <div className="page">
          <div className="eyebrow">Archivos JSON por día</div>
          <div className="row between"><h1 className="h1">Historial</h1>{cargando && <IonSpinner name="crescent" />}</div>

          {!cargando && dias.length === 0 && (
            <div className="empty"><IonIcon icon={mapOutline} /><p>Aún no hay recorridos guardados.<br />Inicia uno desde el mapa.</p></div>
          )}

          {dias.map((d) => {
            const total = d.recorridos.reduce((s, r) => s + r.distanciaM, 0);
            return (
              <div key={d.dia}>
                <div className="day-head">
                  <b>{dayLabel(d.dia)}</b>
                  <span className="row small muted" style={{ gap: 6 }}>
                    {d.recorridos.length} recorrido{d.recorridos.length === 1 ? '' : 's'} · {formatDistance(total)}
                    <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => descargar(d)} aria-label="Descargar JSON"><IonIcon icon={downloadOutline} style={{ fontSize: 17 }} /></button>
                  </span>
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  {d.recorridos.map((r) => (
                    <div key={r.id} className="card track-item" onClick={() => { setSel({ dia: d.dia, rec: r }); setVerJson(false); }} role="button">
                      <div className="ti-icon"><IonIcon icon={footstepsOutline} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700 }}>{formatClock(r.inicio)} – {formatClock(r.fin)}</div>
                        <div className="small t2">{formatDistance(r.distanciaM)} · {formatDuration(r.fin - r.inicio)} · máx {Math.round(r.velMaxKmh)} km/h</div>
                        <div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Fin: {r.motivoFin}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {sel && (
          <div slot="fixed" className="modal-sheet" onClick={() => setSel(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <div className="row between">
                <div>
                  <div className="eyebrow">{dayLabel(sel.dia)}</div>
                  <div className="h1" style={{ fontSize: 21 }}>{formatClock(sel.rec.inicio)} – {formatClock(sel.rec.fin)}</div>
                </div>
                <button className="icon-btn" onClick={() => setSel(null)} aria-label="Cerrar"><IonIcon icon={closeOutline} /></button>
              </div>
              <div className="mt-12"><TrackMap centro={null} ruta={ruta} marcadoresInicioFin ajustar inline resizeKey={sel.rec.inicio} zoomControl={false} /></div>
              <div className="grid-4 mt-12">
                <div className="stat"><div className="k">Distancia</div><div className="v" style={{ fontSize: 15 }}>{formatDistance(sel.rec.distanciaM)}</div></div>
                <div className="stat"><div className="k">Duración</div><div className="v" style={{ fontSize: 15 }}>{formatDuration(sel.rec.fin - sel.rec.inicio)}</div></div>
                <div className="stat"><div className="k">Vel. máx</div><div className="v" style={{ fontSize: 15 }}>{Math.round(sel.rec.velMaxKmh)}<small>km/h</small></div></div>
                <div className="stat"><div className="k">Puntos</div><div className="v" style={{ fontSize: 15 }}>{sel.rec.puntos.length}</div></div>
              </div>
              <div className="card pad mt-12 small">
                <div className="row between"><span className="muted">Inicio</span><span>{sel.rec.motivoInicio}</span></div>
                <div className="row between mt-8"><span className="muted">Fin</span><span>{sel.rec.motivoFin}</span></div>
              </div>
              <div className="row mt-12">
                <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setVerJson((v) => !v)}><IonIcon icon={codeSlashOutline} /> {verJson ? 'Ocultar JSON' : 'Ver JSON'}</button>
                {archivoSel && <button className="btn btn-ghost" onClick={() => descargar(archivoSel)} aria-label="Descargar"><IonIcon icon={downloadOutline} /></button>}
                <button className="btn btn-ghost" onClick={borrar} style={{ color: 'var(--red)' }} aria-label="Eliminar"><IonIcon icon={trashOutline} /></button>
              </div>
              {verJson && <pre className="json mt-12">{JSON.stringify({ ...sel.rec, puntos: sel.rec.puntos.slice(0, 5) }, null, 2)}{sel.rec.puntos.length > 5 ? `\n… y ${sel.rec.puntos.length - 5} puntos más en el archivo trazo/recorridos/${sel.dia}.json` : ''}</pre>}
            </div>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default HistoryPage;
