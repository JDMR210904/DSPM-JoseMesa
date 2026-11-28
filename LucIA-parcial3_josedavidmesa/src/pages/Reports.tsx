import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent, IonSpinner, useIonRouter } from '@ionic/react';
import { alertCircleOutline, documentTextOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { EstadoBadge, SeveridadBadge } from '../components/Badges';
import EtaBar from '../components/EtaBar';
import { getCategoria, getTipo } from '../config/catalog';
import { useAuth } from '../context/AuthContext';
import { useReports } from '../context/ReportsContext';
import useNow from '../hooks/useNow';
import { fechaCorta, tiempoRestante } from '../utils/sla';

type Filtro = 'abiertos' | 'pendiente' | 'en_proceso' | 'atrasados' | 'resuelto' | 'todos';
const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'abiertos', label: 'Abiertos' },
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'en_proceso', label: 'En proceso' },
  { id: 'atrasados', label: 'Atrasados' },
  { id: 'resuelto', label: 'Resueltos' },
  { id: 'todos', label: 'Todos' },
];

// Lista de reportes. Personal: panel de mantenimiento. Estudiante: sus reportes.
const Reports: React.FC = () => {
  const { user, perfil } = useAuth();
  const { reportes, loading, error, cargar, setSeleccionado } = useReports();
  const router = useIonRouter();
  const now = useNow();
  const esTrabajador = perfil?.rol === 'trabajador';
  const [filtro, setFiltro] = useState<Filtro>('abiertos');
  const [soloMios, setSoloMios] = useState(!esTrabajador);

  const lista = useMemo(() => {
    let l = reportes;
    if (soloMios) l = l.filter((r) => r.user_id === user?.id);
    if (filtro === 'abiertos') l = l.filter((r) => r.estado !== 'resuelto');
    else if (filtro === 'atrasados') l = l.filter((r) => r.estado !== 'resuelto' && tiempoRestante(r, now).vencido);
    else if (filtro !== 'todos') l = l.filter((r) => r.estado === filtro);
    // Primero lo más urgente (fecha límite más cercana); resueltos al final
    return [...l].sort((a, b) => {
      if ((a.estado === 'resuelto') !== (b.estado === 'resuelto')) return a.estado === 'resuelto' ? 1 : -1;
      return new Date(a.fecha_limite).getTime() - new Date(b.fecha_limite).getTime();
    });
  }, [reportes, filtro, soloMios, user, now]);

  const base = soloMios ? reportes.filter((r) => r.user_id === user?.id) : reportes;
  const abiertos = base.filter((r) => r.estado !== 'resuelto').length;
  const atrasados = base.filter((r) => r.estado !== 'resuelto' && tiempoRestante(r, now).vencido).length;
  const resueltos = base.filter((r) => r.estado === 'resuelto');
  const aTiempo = resueltos.length ? Math.round((resueltos.filter((r) => !tiempoRestante(r, now).vencido).length / resueltos.length) * 100) : null;

  const abrir = (id: number) => {
    setSeleccionado(id);
    router.push('/tabs/mapa', 'none');
  };

  return (
    <IonPage>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={async (e) => { await cargar(); e.detail.complete(); }}>
          <IonRefresherContent />
        </IonRefresher>
        <div className="page">
          <div className="eyebrow">{esTrabajador ? 'Panel de mantenimiento' : 'Seguimiento'}</div>
          <div className="row between">
            <h1 className="display" style={{ fontSize: 28, margin: '4px 0 0' }}>{soloMios ? 'Mis reportes' : 'Reportes del campus'}</h1>
            {loading && <IonSpinner name="crescent" />}
          </div>

          <div className="grid-3 mt-16">
            <div className="metric"><div className="k">Abiertos</div><div className="v">{abiertos}</div></div>
            <div className="metric"><div className="k">Atrasados</div><div className="v" style={{ color: atrasados ? 'var(--terra)' : undefined }}>{atrasados}</div></div>
            <div className="metric"><div className="k">A tiempo</div><div className="v">{aTiempo == null ? '—' : aTiempo}<small>{aTiempo == null ? '' : '%'}</small></div></div>
          </div>

          <div className="segmented mt-16">
            <button className={soloMios ? 'on' : ''} onClick={() => setSoloMios(true)}>Míos</button>
            <button className={!soloMios ? 'on' : ''} onClick={() => setSoloMios(false)}>Todo el campus</button>
          </div>

          <div className="filters mt-12">
            {FILTROS.map((f) => (
              <button key={f.id} className={`pill ${filtro === f.id ? 'on' : ''}`} onClick={() => setFiltro(f.id)}>{f.label}</button>
            ))}
          </div>

          {error && (
            <div className="alert error mt-12">
              <IonIcon icon={alertCircleOutline} /><span className="grow">{error}</span>
              <button className="btn btn-danger btn-sm" onClick={cargar}>Reintentar</button>
            </div>
          )}

          <div className="stack mt-12">
            {lista.length === 0 && !loading && (
              <div className="empty">
                <IonIcon icon={documentTextOutline} />
                <p>No hay reportes en esta vista.</p>
              </div>
            )}
            {lista.map((r) => {
              const c = getCategoria(r.categoria);
              return (
                <div key={r.id} className="card report-item" onClick={() => abrir(r.id)} role="button">
                  <div className="ri-icon" style={{ background: c.soft, color: c.color }}><IonIcon icon={c.icon} /></div>
                  <div className="ri-body">
                    <div className="row between" style={{ alignItems: 'flex-start' }}>
                      <div className="ri-title">{getTipo(r.categoria, r.tipo).label}</div>
                      <EstadoBadge estado={r.estado} />
                    </div>
                    <div className="ri-desc">{r.descripcion}</div>
                    <EtaBar reporte={r} compact />
                    <div className="row wrap small muted mt-8" style={{ gap: 8 }}>
                      <span>{fechaCorta(r.created_at)}</span>·<span>{r.temperatura_c.toFixed(1)} °C</span>·<SeveridadBadge severidad={r.severidad} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Reports;
