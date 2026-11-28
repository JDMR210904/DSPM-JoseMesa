import { IonContent, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonPage, IonSpinner } from '@ionic/react';
import { alertCircleOutline, closeOutline, keyOutline, searchOutline, trendingUpOutline } from 'ionicons/icons';
import { useState } from 'react';
import GifDetail from '../components/GifDetail';
import GifGrid from '../components/GifGrid';
import { usePrefs } from '../context/PrefsContext';
import useDebounce from '../hooks/useDebounce';
import useGifs from '../hooks/useGifs';
import { GIPHY_KEY } from '../services/http/axiosClient';
import type { Gif, Rating } from '../services/giphy';

const SUGERENCIAS = ['risa', 'gatos', 'fútbol', 'baile', 'sorpresa', 'feliz', 'aplausos', 'perros', 'wow', 'no'];
const RATINGS: Rating[] = ['g', 'pg', 'pg-13', 'r'];

export const Logo: React.FC = () => (
  <div className="logo">
    <span className="mark"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#0D0B14" /></svg></span>
    <span className="grad-text">gifo</span>
  </div>
);

const SearchPage: React.FC = () => {
  const { prefs, setPrefs } = usePrefs();
  const [texto, setTexto] = useState('');
  const q = useDebounce(texto, 450);
  const { gifs, total, cargando, error, ms, usado, hayMas, cargarMas, reintentar } = useGifs(q, prefs.cliente, prefs.rating, prefs.lang);
  const [abierto, setAbierto] = useState<Gif | null>(null);

  return (
    <IonPage>
      <IonContent>
        <div className="page">
          <Logo />
          <div className="tag">Busca y comparte GIFs · API de GIPHY</div>

          {!GIPHY_KEY && (
            <div className="alert warn"><IonIcon icon={keyOutline} /><span className="grow">Falta la API key. Créala en <b>developers.giphy.com</b> y ponla en <code>VITE_GIPHY_API_KEY</code> del archivo <code>.env</code>. Luego reinicia <code>npm run dev</code>.</span></div>
          )}

          <div className="search">
            <div className="search-inner">
              <IonIcon icon={searchOutline} />
              <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar GIFs…" enterKeyHint="search" aria-label="Buscar GIFs" />
              {texto && <button className="icon-btn" onClick={() => setTexto('')} aria-label="Limpiar"><IonIcon icon={closeOutline} /></button>}
            </div>
          </div>

          <div className="chips">
            {SUGERENCIAS.map((s) => (
              <button key={s} className={`chip ${q === s ? 'on' : ''}`} onClick={() => setTexto(s)}>#{s}</button>
            ))}
          </div>

          <div className="controls">
            <div className="seg" role="group" aria-label="Cliente HTTP">
              <button className={prefs.cliente === 'axios' ? 'on' : ''} onClick={() => setPrefs({ cliente: 'axios' })}>Axios</button>
              <button className={prefs.cliente === 'fetch' ? 'on' : ''} onClick={() => setPrefs({ cliente: 'fetch' })}>Fetch</button>
            </div>
            <div className="seg small" role="group" aria-label="Clasificación">
              {RATINGS.map((r) => <button key={r} className={prefs.rating === r ? 'on' : ''} onClick={() => setPrefs({ rating: r })}>{r.toUpperCase()}</button>)}
            </div>
            <div className="seg small" role="group" aria-label="Idioma">
              {['es', 'en'].map((l) => <button key={l} className={prefs.lang === l ? 'on' : ''} onClick={() => setPrefs({ lang: l })}>{l.toUpperCase()}</button>)}
            </div>
          </div>

          <div className="stats">
            {q.trim() ? <span>Resultados para <b>“{q.trim()}”</b></span> : <span className="row" style={{ gap: 5 }}><IonIcon icon={trendingUpOutline} /> <b>Tendencias</b></span>}
            {ms != null && !error && <>· <span className={`badge ${usado}`}>{usado}</span><span className="tnum">{ms} ms</span>· <span className="tnum">{total.toLocaleString('es-CO')} GIFs</span></>}
            {cargando && <IonSpinner name="dots" style={{ height: 16 }} />}
          </div>

          {error && (
            <div className="alert error"><IonIcon icon={alertCircleOutline} /><span className="grow">{error}</span><button className="btn btn-ghost btn-sm" onClick={reintentar}>Reintentar</button></div>
          )}

          {!cargando && !error && gifs.length === 0 && q.trim() && (
            <div className="empty"><div className="big">🔍</div><p>No hay GIFs para “{q.trim()}”. Prueba con otra palabra.</p></div>
          )}

          <GifGrid gifs={gifs} onOpen={setAbierto} />

          <IonInfiniteScroll disabled={!hayMas || !!error} onIonInfinite={async (e) => { await cargarMas(); (e.target as HTMLIonInfiniteScrollElement).complete(); }}>
            <IonInfiniteScrollContent loadingSpinner="dots" />
          </IonInfiniteScroll>
          {hayMas && !cargando && <button className="btn btn-ghost block mt-12" onClick={cargarMas}>Cargar más</button>}
        </div>
        {abierto && <GifDetail gif={abierto} onClose={() => setAbierto(null)} />}
      </IonContent>
    </IonPage>
  );
};

export default SearchPage;
