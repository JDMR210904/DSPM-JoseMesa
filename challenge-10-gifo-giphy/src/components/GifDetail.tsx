import { IonIcon } from '@ionic/react';
import { closeOutline, copyOutline, heart, heartOutline, openOutline, shareSocialOutline } from 'ionicons/icons';
import { usePrefs } from '../context/PrefsContext';
import type { Gif } from '../services/giphy';
import { useToast } from './Toast';

const kb = (b: number | null) => (b == null ? '—' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

const GifDetail: React.FC<{ gif: Gif; onClose: () => void }> = ({ gif, onClose }) => {
  const { esFavorito, alternarFavorito } = usePrefs();
  const toast = useToast();
  const fav = esFavorito(gif.id);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(gif.url);
      toast('Enlace copiado');
    } catch {
      toast('No se pudo copiar');
    }
  };
  const compartir = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: gif.titulo, url: gif.url });
      } catch {
        /* cancelado */
      }
    } else copiar();
  };

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="small muted">Powered by GIPHY</span>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><IonIcon icon={closeOutline} /></button>
        </div>
        <div className="media">
          {gif.mp4 ? <video src={gif.mp4} poster={gif.miniatura} autoPlay loop muted playsInline /> : <img src={gif.original} alt={gif.titulo} />}
        </div>
        <h2>{gif.titulo}</h2>
        <div className="small t2">{gif.usuario ? `por ${gif.usuario}` : 'Autor desconocido'}</div>
        <div className="meta">
          <div><small>Rating</small><b>{gif.rating?.toUpperCase() || '—'}</b></div>
          <div><small>Tamaño</small><b>{kb(gif.peso)}</b></div>
          <div><small>ID</small><b style={{ fontSize: 12 }}>{gif.id.slice(0, 10)}</b></div>
        </div>
        <div className="actions">
          <button className="btn btn-ghost" onClick={() => alternarFavorito(gif)} style={{ color: fav ? 'var(--pink)' : undefined }}><IonIcon icon={fav ? heart : heartOutline} />{fav ? 'Guardado' : 'Favorito'}</button>
          <button className="btn btn-ghost" onClick={copiar}><IonIcon icon={copyOutline} />Copiar</button>
          <button className="btn btn-ghost" onClick={compartir}><IonIcon icon={shareSocialOutline} />Compartir</button>
          <a className="btn btn-ghost" href={gif.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><IonIcon icon={openOutline} />GIPHY</a>
        </div>
      </div>
    </div>
  );
};

export default GifDetail;
