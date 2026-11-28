import { IonIcon, IonSpinner } from '@ionic/react';
import { checkmarkDoneOutline, closeOutline, playOutline, refreshOutline, trashOutline } from 'ionicons/icons';
import { useState } from 'react';
import { Estado, getTipo } from '../config/catalog';
import { useAuth } from '../context/AuthContext';
import { Reporte, useReports } from '../context/ReportsContext';
import { fechaCorta } from '../utils/sla';
import { CategoriaBadge, EstadoBadge, SeveridadBadge } from './Badges';
import EtaBar from './EtaBar';
import { useToast } from './Toast';

// Detalle completo de un reporte (se muestra al tocar un marcador)
const ReportDetail: React.FC<{ reporte: Reporte; onClose: () => void }> = ({ reporte: r, onClose }) => {
  const { user, perfil } = useAuth();
  const { cambiarEstado, eliminar } = useReports();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const esTrabajador = perfil?.rol === 'trabajador';
  const esAutor = user?.id === r.user_id;

  const accion = async (nombre: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(nombre);
    setError(null);
    try {
      await fn();
      toast(ok);
    } catch (e: any) {
      setError(e?.message ?? 'No se pudo completar la acción');
    } finally {
      setBusy(null);
    }
  };

  const mover = (estado: Estado, ok: string) => accion(estado, () => cambiarEstado(r.id, estado), ok);

  return (
    <div>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="stack" style={{ gap: 8 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            <CategoriaBadge categoria={r.categoria} />
            <EstadoBadge estado={r.estado} />
          </div>
          <div className="display" style={{ fontSize: 22 }}>{getTipo(r.categoria, r.tipo).label}</div>
          <div className="small muted">{fechaCorta(r.created_at)} · por {esAutor ? 'ti' : r.autor_nombre ?? 'usuario'}</div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><IonIcon icon={closeOutline} /></button>
      </div>

      <p style={{ fontSize: 15, lineHeight: 1.5, margin: '14px 0' }}>{r.descripcion}</p>

      <div className="card flat pad" style={{ padding: 14, background: 'var(--surface-2)' }}>
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="eyebrow">Tiempo de corrección</span>
          <SeveridadBadge severidad={r.severidad} />
        </div>
        <EtaBar reporte={r} />
      </div>

      <div className="grid-3 mt-12">
        <div className="metric"><div className="k">Temp.</div><div className="v">{r.temperatura_c.toFixed(1)}<small>°C</small></div></div>
        <div className="metric"><div className="k">Humedad</div><div className="v">{Math.round(r.humedad_pct)}<small>%</small></div></div>
        <div className="metric"><div className="k">Elevación</div><div className="v">{r.elevacion_m != null ? Math.round(r.elevacion_m) : '—'}<small>m</small></div></div>
      </div>
      <div className="grid-2 mt-8">
        <div className="metric">
          <div className="k">Ubicación</div>
          <div className="tnum" style={{ fontWeight: 700, fontSize: 13.5, marginTop: 4 }}>{r.latitud.toFixed(5)}, {r.longitud.toFixed(5)}</div>
        </div>
        <div className="metric">
          <div className="k">Acelerómetro</div>
          <div className="tnum" style={{ fontWeight: 700, fontSize: 13.5, marginTop: 4 }}>
            {r.accel_x.toFixed(2)} · {r.accel_y.toFixed(2)} · {r.accel_z.toFixed(2)}
          </div>
        </div>
      </div>

      {error && <div className="alert error mt-12">{error}</div>}

      {esTrabajador && (
        <div className="mt-16">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Gestión (personal)</div>
          <div className="row">
            {r.estado === 'pendiente' && (
              <button className="btn btn-primary block" disabled={!!busy} onClick={() => mover('en_proceso', 'Reporte en proceso')}>
                {busy === 'en_proceso' ? <IonSpinner name="crescent" /> : <><IonIcon icon={playOutline} /> Iniciar atención</>}
              </button>
            )}
            {r.estado === 'en_proceso' && (
              <button className="btn btn-success block" disabled={!!busy} onClick={() => mover('resuelto', 'Reporte marcado como resuelto')}>
                {busy === 'resuelto' ? <IonSpinner name="crescent" /> : <><IonIcon icon={checkmarkDoneOutline} /> Marcar resuelto</>}
              </button>
            )}
            {r.estado === 'resuelto' && (
              <button className="btn btn-secondary block" disabled={!!busy} onClick={() => mover('pendiente', 'Reporte reabierto')}>
                {busy === 'pendiente' ? <IonSpinner name="crescent" /> : <><IonIcon icon={refreshOutline} /> Reabrir</>}
              </button>
            )}
          </div>
        </div>
      )}

      {(esAutor || esTrabajador) && (
        <button
          className="btn btn-link block mt-8"
          style={{ color: 'var(--terra)' }}
          disabled={!!busy}
          onClick={() => accion('delete', async () => { await eliminar(r.id); onClose(); }, 'Reporte eliminado')}
        >
          <IonIcon icon={trashOutline} /> Eliminar reporte
        </button>
      )}
    </div>
  );
};

export default ReportDetail;
