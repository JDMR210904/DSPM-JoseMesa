import { IonIcon } from '@ionic/react';
import { heart, heartOutline } from 'ionicons/icons';
import { useState } from 'react';
import { usePrefs } from '../context/PrefsContext';
import type { Gif } from '../services/giphy';

const Tile: React.FC<{ gif: Gif; i: number; onOpen: (g: Gif) => void }> = ({ gif, i, onOpen }) => {
  const { esFavorito, alternarFavorito } = usePrefs();
  const [listo, setListo] = useState(false);
  const fav = esFavorito(gif.id);
  return (
    <div className="tile" style={{ aspectRatio: `${gif.ancho} / ${gif.alto}`, animationDelay: `${(i % 12) * 30}ms` }} onClick={() => onOpen(gif)} role="button" aria-label={gif.titulo}>
      {!listo && <div className="ph" />}
      <img src={gif.miniatura} alt={gif.titulo} loading="lazy" onLoad={() => setListo(true)} />
      <button className={`fav ${fav ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); alternarFavorito(gif); }} aria-label="Favorito">
        <IonIcon icon={fav ? heart : heartOutline} />
      </button>
    </div>
  );
};

// Cuadrícula tipo mosaico (columnas CSS)
const GifGrid: React.FC<{ gifs: Gif[]; onOpen: (g: Gif) => void }> = ({ gifs, onOpen }) => (
  <div className="masonry">
    {gifs.map((g, i) => <Tile key={g.id} gif={g} i={i} onOpen={onOpen} />)}
  </div>
);

export default GifGrid;
