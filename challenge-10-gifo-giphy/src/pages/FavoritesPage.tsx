import { IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import GifDetail from '../components/GifDetail';
import GifGrid from '../components/GifGrid';
import { usePrefs } from '../context/PrefsContext';
import type { Gif } from '../services/giphy';
import { Logo } from './SearchPage';

const FavoritesPage: React.FC = () => {
  const { favoritos } = usePrefs();
  const [abierto, setAbierto] = useState<Gif | null>(null);
  return (
    <IonPage>
      <IonContent>
        <div className="page">
          <Logo />
          <div className="tag">Tus favoritos · guardados en este dispositivo</div>
          <div className="stats"><b>{favoritos.length}</b> GIF{favoritos.length === 1 ? '' : 's'}</div>
          {favoritos.length === 0 ? (
            <div className="empty"><div className="big">💜</div><p>Toca el corazón de un GIF para guardarlo aquí.</p></div>
          ) : (
            <GifGrid gifs={favoritos} onOpen={setAbierto} />
          )}
        </div>
        {abierto && <GifDetail gif={abierto} onClose={() => setAbierto(null)} />}
      </IonContent>
    </IonPage>
  );
};

export default FavoritesPage;
