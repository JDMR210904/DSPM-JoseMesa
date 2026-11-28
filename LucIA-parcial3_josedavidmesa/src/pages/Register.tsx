import { IonContent, IonIcon, IonPage, IonSpinner, useIonRouter } from '@ionic/react';
import { arrowForward, constructOutline, keyOutline, lockClosedOutline, mailOutline, personOutline, schoolOutline } from 'ionicons/icons';
import { FormEvent, useState } from 'react';
import Brand from '../components/Brand';
import { Rol, useAuth } from '../context/AuthContext';

const Register: React.FC = () => {
  const { register, error, info, setError, setInfo } = useAuth();
  const router = useIonRouter();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<Rol>('estudiante');
  const [codigo, setCodigo] = useState('');
  const [busy, setBusy] = useState(false);

  const valido = nombre.trim().length >= 2 && email.includes('@') && password.length >= 6 && (rol === 'estudiante' || codigo.trim().length > 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await register(nombre, email, password, rol === 'trabajador' ? codigo : undefined);
    setBusy(false);
    if (ok) router.push('/tabs/mapa', 'root', 'replace');
  };

  return (
    <IonPage>
      <IonContent>
        <div className="page auth">
          <div className="auth-hero" style={{ marginBottom: 20 }}>
            <Brand size="lg" />
          </div>

          <form className="card pad stack" onSubmit={submit}>
            <div className="display" style={{ fontSize: 22 }}>Crear cuenta</div>

            <div>
              <label className="label">Tipo de usuario</label>
              <div className="segmented">
                <button type="button" className={rol === 'estudiante' ? 'on' : ''} onClick={() => setRol('estudiante')}>
                  <IonIcon icon={schoolOutline} /> Estudiante
                </button>
                <button type="button" className={rol === 'trabajador' ? 'on' : ''} onClick={() => setRol('trabajador')}>
                  <IonIcon icon={constructOutline} /> Personal
                </button>
              </div>
              <div className="small muted mt-8">
                {rol === 'estudiante'
                  ? 'Reporta problemas del campus y sigue su estado.'
                  : 'Personal de mantenimiento: además de reportar, gestiona y resuelve los reportes.'}
              </div>
            </div>

            <div>
              <label className="label">Nombre completo</label>
              <div className="field">
                <IonIcon icon={personOutline} />
                <input placeholder="Nombre Apellido" maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Correo</label>
              <div className="field">
                <IonIcon icon={mailOutline} />
                <input type="email" autoComplete="email" placeholder="correo@luc-ia.edu.co" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Contraseña</label>
              <div className="field">
                <IonIcon icon={lockClosedOutline} />
                <input type="password" autoComplete="new-password" placeholder="Mínimo 6 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>
            {rol === 'trabajador' && (
              <div>
                <label className="label">Código de personal</label>
                <div className="field">
                  <IonIcon icon={keyOutline} />
                  <input placeholder="Entregado por la oficina de planta física" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
                </div>
                <div className="small muted mt-8">Se valida en el servidor. Si es incorrecto, la cuenta se crea como estudiante.</div>
              </div>
            )}

            {error && <div className="alert error">{error}</div>}
            {info && <div className="alert info">{info}</div>}
            <button className="btn btn-primary block" type="submit" disabled={busy || !valido}>
              {busy ? <IonSpinner name="crescent" /> : <>Crear cuenta <IonIcon icon={arrowForward} /></>}
            </button>
          </form>

          <button className="btn-link" onClick={() => { setError(null); setInfo(null); router.push('/login', 'back'); }}>
            ¿Ya tienes cuenta? <b>Inicia sesión</b>
          </button>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Register;
