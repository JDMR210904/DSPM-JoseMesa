import { IonContent, IonIcon, IonPage, IonSpinner, useIonRouter } from '@ionic/react';
import { arrowForward, lockClosedOutline, mailOutline } from 'ionicons/icons';
import { FormEvent, useState } from 'react';
import Brand from '../components/Brand';
import { useAuth } from '../context/AuthContext';

const Login: React.FC = () => {
  const { login, error, info, setError, setInfo } = useAuth();
  const router = useIonRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await login(email, password);
    setBusy(false);
    if (ok) router.push('/tabs/mapa', 'root', 'replace');
  };

  return (
    <IonPage>
      <IonContent>
        <div className="page auth">
          <div className="auth-hero">
            <Brand size="lg" />
            <p>Reporta los puntos del campus que necesitan atención y sigue su solución en tiempo real.</p>
          </div>

          <form className="card pad stack" onSubmit={submit}>
            <div className="display" style={{ fontSize: 22 }}>Iniciar sesión</div>
            <div>
              <label className="label">Correo institucional</label>
              <div className="field">
                <IonIcon icon={mailOutline} />
                <input type="email" autoComplete="email" placeholder="nombre@uao.edu.co" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Contraseña</label>
              <div className="field">
                <IonIcon icon={lockClosedOutline} />
                <input type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>
            {error && <div className="alert error">{error}</div>}
            {info && <div className="alert info">{info}</div>}
            <button className="btn btn-primary block" type="submit" disabled={busy || !email || !password}>
              {busy ? <IonSpinner name="crescent" /> : <>Ingresar <IonIcon icon={arrowForward} /></>}
            </button>
          </form>

          <button className="btn-link" onClick={() => { setError(null); setInfo(null); router.push('/register', 'forward'); }}>
            ¿No tienes cuenta? <b>Regístrate</b>
          </button>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;
