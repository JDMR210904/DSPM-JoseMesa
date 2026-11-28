import { IonContent, IonIcon, IonPage, useIonRouter } from '@ionic/react';
import { constructOutline, logOutOutline, schoolOutline } from 'ionicons/icons';
import Brand from '../components/Brand';
import { CATEGORIAS, SEVERIDADES } from '../config/catalog';
import { useAuth } from '../context/AuthContext';
import { useReports } from '../context/ReportsContext';
import { formatHoras } from '../utils/sla';

const Profile: React.FC = () => {
  const { user, perfil, logout } = useAuth();
  const { reportes } = useReports();
  const router = useIonRouter();
  const mios = reportes.filter((r) => r.user_id === user?.id);
  const esTrabajador = perfil?.rol === 'trabajador';

  const salir = async () => {
    await logout();
    router.push('/login', 'root', 'replace');
  };

  return (
    <IonPage>
      <IonContent>
        <div className="page">
          <Brand />

          <div className="card pad mt-24">
            <div className="row">
              <div className="avatar lg">{(perfil?.nombre ?? '?').slice(0, 1).toUpperCase()}</div>
              <div style={{ minWidth: 0 }}>
                <div className="display" style={{ fontSize: 22 }}>{perfil?.nombre}</div>
                <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</div>
                <span className="chip mt-8" style={{ background: esTrabajador ? 'var(--primary-soft)' : 'var(--sage-soft)', color: esTrabajador ? 'var(--primary-dark)' : '#4A5E3F' }}>
                  <IonIcon icon={esTrabajador ? constructOutline : schoolOutline} /> {esTrabajador ? 'Personal de mantenimiento' : 'Estudiante'}
                </span>
              </div>
            </div>
            <div className="grid-3 mt-16">
              <div className="metric"><div className="k">Reportes</div><div className="v">{mios.length}</div></div>
              <div className="metric"><div className="k">Abiertos</div><div className="v">{mios.filter((r) => r.estado !== 'resuelto').length}</div></div>
              <div className="metric"><div className="k">Resueltos</div><div className="v">{mios.filter((r) => r.estado === 'resuelto').length}</div></div>
            </div>
          </div>

          <div className="card pad mt-12">
            <div className="eyebrow">¿Cómo se estima el tiempo de corrección?</div>
            <p className="small text-2" style={{ lineHeight: 1.5 }}>
              Cada tipo de daño tiene un tiempo base. Se ajusta por la <b>severidad</b> (alta ×0,5 · media ×1 · baja ×1,5), por el
              <b> clima</b> (+25 % si la humedad es ≥ 85 % en daños exteriores) y por la <b>carga de trabajo</b> (+10 % por cada caso
              abierto de la misma categoría a partir del tercero, máx. +50 %).
            </p>
            {CATEGORIAS.map((c) => (
              <div key={c.id} className="mt-8">
                <div className="row small" style={{ fontWeight: 800, color: c.color }}><span className="dot" style={{ background: c.color }} /> {c.id}</div>
                {c.tipos.map((t) => (
                  <div className="factor" key={t.id}><span>{t.label}</span><span>base {formatHoras(t.horasBase)}</span></div>
                ))}
              </div>
            ))}
            <div className="row wrap mt-12" style={{ gap: 6 }}>
              {SEVERIDADES.map((s) => (
                <span key={s.id} className="chip" style={{ background: 'var(--surface-2)', color: s.color, border: '1px solid var(--border)' }}>{s.label} ×{s.factor}</span>
              ))}
            </div>
          </div>

          <button className="btn btn-secondary block mt-16" onClick={salir}><IonIcon icon={logOutOutline} /> Cerrar sesión</button>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Profile;
