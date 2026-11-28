import { IonContent, IonIcon, IonPage, IonSpinner, useIonRouter } from '@ionic/react';
import {
  alertCircleOutline, checkmarkCircle, chevronBackOutline, ellipseOutline, locateOutline, phonePortraitOutline,
  refreshOutline, saveOutline,
} from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { useToast } from '../components/Toast';
import { CATEGORIAS, Categoria, getCategoria, SEVERIDADES, Severidad } from '../config/catalog';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useReports } from '../context/ReportsContext';
import useMotionCapture, { Muestra } from '../hooks/useMotionCapture';
import { estimarTiempo, formatHoras } from '../utils/sla';

const MAX_DESC = 280;

// Barra de un eje del acelerómetro (rango aproximado ±12 m/s²)
const Axis: React.FC<{ label: string; value: number | undefined; color: string }> = ({ label, value, color }) => {
  const v = value ?? 0;
  const pct = Math.min(50, (Math.abs(v) / 12) * 50);
  return (
    <div className="axis">
      <b>{label}</b>
      <div className="track">
        <div className="fill" style={{ background: color, left: v >= 0 ? '50%' : `${50 - pct}%`, width: `${pct}%` }} />
      </div>
      <span>{value === undefined ? '—' : v.toFixed(2)}</span>
    </div>
  );
};

const NewReport: React.FC = () => {
  const { perfil } = useAuth();
  const loc = useLocation();
  const { crear, setSeleccionado, abiertosPorCategoria } = useReports();
  const motion = useMotionCapture();
  const toast = useToast();
  const router = useIonRouter();

  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [tipo, setTipo] = useState<string | null>(null);
  const [severidad, setSeveridad] = useState<Severidad>('media');
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  const paso1 = !!loc.coords && !!loc.clima;
  const paso2 = !!motion.resultado;
  const paso3 = !!categoria && !!tipo && descripcion.trim().length >= 5;
  const completo = paso1 && paso2 && paso3;

  // Estimación del tiempo de corrección (se recalcula en vivo)
  const estimacion = useMemo(
    () =>
      categoria && tipo
        ? estimarTiempo({
            categoria,
            tipo,
            severidad,
            humedad: loc.clima?.humedad ?? null,
            abiertosEnCategoria: abiertosPorCategoria[categoria] ?? 0,
          })
        : null,
    [categoria, tipo, severidad, loc.clima, abiertosPorCategoria]
  );

  const faltantes = [
    !loc.coords && 'Ubicación (toca "Ubicarme")',
    loc.coords && !loc.clima && 'Datos del clima',
    !paso2 && 'Lectura del acelerómetro',
    !categoria && 'Categoría',
    categoria && !tipo && 'Tipo de daño',
    descripcion.trim().length < 5 && 'Descripción (mín. 5 caracteres)',
  ].filter(Boolean) as string[];

  const back = () => (router.canGoBack() ? router.goBack() : router.push('/tabs/mapa', 'back'));

  // Se guarda SOLO si todos los datos están completos
  const guardar = async () => {
    if (!completo || !loc.coords || !loc.clima || !motion.resultado || !categoria || !tipo || !estimacion) return;
    setGuardando(true);
    setErrorGuardar(null);
    const m: Muestra = motion.resultado;
    const limite = new Date(Date.now() + estimacion.horas * 3600000).toISOString();
    try {
      const nuevo = await crear({
        categoria,
        descripcion: descripcion.trim(),
        latitud: loc.coords.lat,
        longitud: loc.coords.lng,
        accel_x: Number(m.x.toFixed(4)),
        accel_y: Number(m.y.toFixed(4)),
        accel_z: Number(m.z.toFixed(4)),
        temperatura_c: loc.clima.temperatura,
        humedad_pct: loc.clima.humedad,
        elevacion_m: loc.elevacion,
        tipo,
        severidad,
        horas_estimadas: estimacion.horas,
        fecha_limite: limite,
        autor_nombre: perfil?.nombre ?? null,
      });
      toast(`Reporte guardado · corrección estimada en ${formatHoras(estimacion.horas)}`);
      setSeleccionado(nuevo.id); // el mapa se centra en el nuevo marcador
      setCategoria(null);
      setTipo(null);
      setSeveridad('media');
      setDescripcion('');
      router.push('/tabs/mapa', 'back');
    } catch (e: any) {
      setErrorGuardar('No se pudo guardar el reporte: ' + (e?.message ?? 'error desconocido'));
    } finally {
      setGuardando(false);
    }
  };

  const enVivo = motion.capturando ? motion.enVivo : motion.resultado;

  return (
    <IonPage>
      <IonContent>
        <div className="page">
          <div className="topbar">
            <button className="icon-btn" onClick={back} aria-label="Volver"><IonIcon icon={chevronBackOutline} /></button>
            <div>
              <div className="eyebrow">Nuevo reporte</div>
              <div className="display" style={{ fontSize: 24 }}>¿Qué encontraste?</div>
            </div>
          </div>

          <div className="progress-steps">
            <span className={paso1 ? 'on' : ''} /><span className={paso2 ? 'on' : ''} /><span className={paso3 ? 'on' : ''} />
          </div>

          <div className="stack">
            {/* ── Paso 1: Ubicación ── */}
            <section className={`card step ${paso1 ? 'done' : ''}`}>
              <div className="step-head">
                <div className="step-num">{paso1 ? <IonIcon icon={checkmarkCircle} /> : 1}</div>
                <div>
                  <div className="step-title">Capturar la ubicación</div>
                  <div className="step-sub">Coordenadas obtenidas con "Ubicarme" y clima del punto</div>
                </div>
              </div>

              {loc.coords ? (
                <>
                  <div className="grid-2">
                    <div className="metric"><div className="k">Latitud</div><div className="v" style={{ fontSize: 16 }}>{loc.coords.lat.toFixed(5)}</div></div>
                    <div className="metric"><div className="k">Longitud</div><div className="v" style={{ fontSize: 16 }}>{loc.coords.lng.toFixed(5)}</div></div>
                  </div>
                  <div className="grid-3 mt-8">
                    <div className="metric"><div className="k">Temp.</div><div className="v">{loc.cargandoClima ? '…' : loc.clima ? loc.clima.temperatura.toFixed(1) : '—'}<small>°C</small></div></div>
                    <div className="metric"><div className="k">Humedad</div><div className="v">{loc.cargandoClima ? '…' : loc.clima ? loc.clima.humedad : '—'}<small>%</small></div></div>
                    <div className="metric"><div className="k">Elevación</div><div className="v">{loc.cargandoClima ? '…' : loc.elevacion != null ? Math.round(loc.elevacion) : '—'}<small>m</small></div></div>
                  </div>
                  <div className="small muted mt-8">Precisión del GPS: ±{Math.round(loc.coords.accuracy)} m</div>
                </>
              ) : (
                <p className="small text-2" style={{ margin: '0 0 4px' }}>Aún no tienes una ubicación. Tócala para obtenerla y consultar el clima del punto.</p>
              )}

              {loc.errorUbicacion && (
                <div className="alert error mt-12"><IonIcon icon={alertCircleOutline} /><span className="grow">{loc.errorUbicacion.mensaje}</span></div>
              )}
              {loc.errorClima && (
                <div className="alert error mt-12">
                  <IonIcon icon={alertCircleOutline} /><span className="grow">{loc.errorClima}</span>
                  <button className="btn btn-danger btn-sm" onClick={loc.reintentarClima}>Reintentar</button>
                </div>
              )}

              <button className="btn btn-secondary block mt-12" onClick={loc.ubicarme} disabled={loc.locating}>
                {loc.locating ? <IonSpinner name="crescent" /> : <><IonIcon icon={loc.coords ? refreshOutline : locateOutline} /> {loc.coords ? 'Actualizar ubicación' : 'Ubicarme'}</>}
              </button>
            </section>

            {/* ── Paso 2: Movimiento ── */}
            <section className={`card step ${paso2 ? 'done' : ''}`}>
              <div className="step-head">
                <div className="step-num">{paso2 ? <IonIcon icon={checkmarkCircle} /> : 2}</div>
                <div style={{ flex: 1 }}>
                  <div className="step-title">Medir el movimiento</div>
                  <div className="step-sub">Lectura del acelerómetro durante 3 segundos</div>
                </div>
                {motion.capturando && <div className="countdown tnum">{Math.ceil(motion.restante)}</div>}
              </div>

              <div className="stack" style={{ gap: 10 }}>
                <Axis label="x" value={enVivo?.x} color="#B9855A" />
                <Axis label="y" value={enVivo?.y} color="#7B5B45" />
                <Axis label="z" value={enVivo?.z} color="#7E8F72" />
              </div>
              <div className="small muted mt-8">
                {motion.capturando
                  ? `Mueve el teléfono… ${motion.lecturas} lecturas`
                  : motion.resultado
                    ? `Última muestra válida guardada (${motion.lecturas} lecturas). Unidad: m/s².`
                    : 'Al tocar el botón se mostrarán los valores en vivo.'}
              </div>
              {motion.error && <div className="alert error mt-12"><IonIcon icon={alertCircleOutline} /><span className="grow">{motion.error}</span></div>}

              <button className="btn btn-secondary block mt-12" onClick={motion.capturar} disabled={motion.capturando}>
                {motion.capturando ? <><IonSpinner name="dots" /> Capturando…</> : <><IonIcon icon={phonePortraitOutline} /> {motion.resultado ? 'Capturar de nuevo' : 'Capturar movimiento'}</>}
              </button>
            </section>

            {/* ── Paso 3: Hallazgo ── */}
            <section className={`card step ${paso3 ? 'done' : ''}`}>
              <div className="step-head">
                <div className="step-num">{paso3 ? <IonIcon icon={checkmarkCircle} /> : 3}</div>
                <div>
                  <div className="step-title">Describir el hallazgo</div>
                  <div className="step-sub">Categoría, tipo de daño, severidad y descripción</div>
                </div>
              </div>

              <label className="label">Categoría</label>
              <div className="grid-3">
                {CATEGORIAS.map((c) => (
                  <button key={c.id} className={`option ${categoria === c.id ? 'on' : ''}`} onClick={() => { setCategoria(c.id); setTipo(null); }}>
                    <span className="opt-icon" style={{ background: c.soft, color: c.color }}><IonIcon icon={c.icon} /></span>
                    <b>{c.id}</b>
                    <small>{c.descripcion}</small>
                  </button>
                ))}
              </div>

              {categoria && (
                <>
                  <label className="label mt-16">Tipo de daño</label>
                  <div className="pill-list">
                    {getCategoria(categoria).tipos.map((t) => (
                      <button key={t.id} className={`pill ${tipo === t.id ? 'on' : ''}`} onClick={() => setTipo(t.id)}>{t.label}</button>
                    ))}
                  </div>
                </>
              )}

              <label className="label mt-16">Severidad</label>
              <div className="grid-3">
                {SEVERIDADES.map((s) => (
                  <button key={s.id} className={`option ${severidad === s.id ? 'on' : ''}`} onClick={() => setSeveridad(s.id)}>
                    <b style={{ color: s.color }}>{s.label}</b>
                    <small>{s.hint}</small>
                  </button>
                ))}
              </div>

              <label className="label mt-16">Descripción</label>
              <textarea
                className="textarea"
                maxLength={MAX_DESC}
                placeholder="Ej.: Rama grande caída sobre el sendero que va del bloque C a la biblioteca."
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
              <div className="counter">{descripcion.length}/{MAX_DESC}</div>
            </section>

            {/* ── Estimación ── */}
            {estimacion && (
              <section className="card pad eta">
                <div className="eyebrow">Tiempo estimado de corrección</div>
                <div className="big mt-8">{formatHoras(estimacion.horas)}</div>
                <div className="small text-2" style={{ marginBottom: 10 }}>
                  Fecha límite aprox.: {new Date(Date.now() + estimacion.horas * 3600000).toLocaleString('es-CO', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                </div>
                {estimacion.factores.map((f) => (
                  <div className="factor" key={f.label}><span>{f.label}</span><span>{f.detalle}</span></div>
                ))}
              </section>
            )}

            {/* ── Guardar ── */}
            {!completo && (
              <div className="card flat pad" style={{ background: 'var(--surface-2)' }}>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Falta para guardar</div>
                {faltantes.map((f) => (
                  <div key={f} className="row small text-2" style={{ padding: '3px 0' }}><IonIcon icon={ellipseOutline} style={{ color: 'var(--muted)' }} /> {f}</div>
                ))}
              </div>
            )}
            {errorGuardar && (
              <div className="alert error">
                <IonIcon icon={alertCircleOutline} /><span className="grow">{errorGuardar}</span>
                <button className="btn btn-danger btn-sm" onClick={guardar}>Reintentar</button>
              </div>
            )}
            <button className="btn btn-primary block" style={{ height: 56 }} onClick={guardar} disabled={!completo || guardando}>
              {guardando ? <IonSpinner name="crescent" /> : <><IonIcon icon={saveOutline} /> Guardar reporte</>}
            </button>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default NewReport;
