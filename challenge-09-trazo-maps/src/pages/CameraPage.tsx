import { IonContent, IonIcon, IonPage, IonSpinner, useIonViewWillEnter } from '@ionic/react';
import { alertCircleOutline, cameraOutline, closeOutline, downloadOutline, saveOutline, trashOutline } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { useToast } from '../components/Toast';
import { useTracker } from '../context/TrackerContext';
import { borrarFoto, guardarFoto, listarFotos } from '../services/photosStore';
import { marcaDeAgua } from '../utils/watermark';

type FotoGuardada = Awaited<ReturnType<typeof listarFotos>>[number];

const descargar = (src: string, nombre: string) => {
  const a = document.createElement('a');
  a.href = src;
  a.download = nombre;
  a.click();
};

// d. Foto con la ubicación actual como marca de agua
const CameraPage: React.FC = () => {
  const t = useTracker();
  const toast = useToast();
  const [foto, setFoto] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galeria, setGaleria] = useState<FotoGuardada[]>([]);
  const [ver, setVer] = useState<FotoGuardada | null>(null);

  const cargarGaleria = useCallback(async () => setGaleria(await listarFotos()), []);
  useIonViewWillEnter(() => {
    cargarGaleria();
  });

  const tomar = async () => {
    setError(null);
    try {
      const img = await Camera.getPhoto({ quality: 85, width: 1600, resultType: CameraResultType.DataUrl, source: CameraSource.Camera });
      if (!img.dataUrl) return;
      setProcesando(true);
      if (!t.fix) await t.ubicarme(); // la marca necesita la ubicación
      const f = t.fix;
      const lineas = [
        t.direccion?.calle || t.direccion?.barrio || 'Ubicación actual',
        f ? `${f.lat.toFixed(5)}, ${f.lng.toFixed(5)}  ·  ±${Math.round(f.acc)} m` : 'Ubicación no disponible',
        (t.direccion?.texto ?? '').slice(0, 70),
        new Date().toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }),
      ].filter(Boolean);
      setFoto(await marcaDeAgua(img.dataUrl, lineas));
    } catch (e: any) {
      if (!/cancel/i.test(String(e?.message))) setError(e?.message ?? 'No se pudo tomar la foto');
    } finally {
      setProcesando(false);
    }
  };

  const guardar = async () => {
    if (!foto) return;
    setProcesando(true);
    try {
      await guardarFoto(foto, { t: Date.now(), lat: t.fix?.lat ?? 0, lng: t.fix?.lng ?? 0, direccion: t.direccion?.texto ?? '' });
      setFoto(null);
      toast('Foto guardada en el dispositivo');
      cargarGaleria();
    } catch (e: any) {
      setError('No se pudo guardar: ' + (e?.message ?? ''));
    } finally {
      setProcesando(false);
    }
  };

  return (
    <IonPage>
      <IonContent>
        <div className="page">
          <div className="eyebrow">Cámara + GPS</div>
          <h1 className="h1">Foto con ubicación</h1>
          <p className="small t2">La foto se marca con la dirección, las coordenadas y la fecha.</p>

          {foto ? (
            <div className="stack">
              <img className="preview" src={foto} alt="Foto con marca de agua" />
              <div className="row">
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={guardar} disabled={procesando}>{procesando ? <IonSpinner name="crescent" /> : <><IonIcon icon={saveOutline} /> Guardar</>}</button>
                <button className="btn btn-ghost" onClick={() => descargar(foto, `trazo-${Date.now()}.jpg`)} aria-label="Descargar"><IonIcon icon={downloadOutline} /></button>
                <button className="btn btn-ghost" onClick={() => setFoto(null)} aria-label="Descartar"><IonIcon icon={closeOutline} /></button>
              </div>
            </div>
          ) : (
            <button className="btn btn-primary block" style={{ height: 56 }} onClick={tomar} disabled={procesando}>
              {procesando ? <IonSpinner name="crescent" /> : <><IonIcon icon={cameraOutline} /> Tomar foto</>}
            </button>
          )}
          {error && <div className="alert error mt-12"><IonIcon icon={alertCircleOutline} /><span className="grow">{error}</span></div>}

          <div className="eyebrow mt-16" style={{ marginBottom: 8 }}>Guardadas ({galeria.length})</div>
          {galeria.length === 0 ? (
            <div className="small muted">Aún no hay fotos.</div>
          ) : (
            <div className="gallery">
              {galeria.map((g) => <img key={g.archivo} src={g.src} alt={g.direccion} onClick={() => setVer(g)} />)}
            </div>
          )}
        </div>

        {ver && (
          <div slot="fixed" className="modal-sheet" onClick={() => setVer(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <img className="preview" src={ver.src} alt="" />
              <div className="small t2 mt-8">{new Date(ver.t).toLocaleString('es-CO')} · {ver.lat.toFixed(5)}, {ver.lng.toFixed(5)}</div>
              <div className="row mt-12">
                <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => descargar(ver.src, ver.archivo)}><IonIcon icon={downloadOutline} /> Descargar</button>
                <button className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={async () => { await borrarFoto(ver.archivo); setVer(null); cargarGaleria(); }} aria-label="Eliminar"><IonIcon icon={trashOutline} /></button>
                <button className="btn btn-ghost" onClick={() => setVer(null)} aria-label="Cerrar"><IonIcon icon={closeOutline} /></button>
              </div>
            </div>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default CameraPage;
