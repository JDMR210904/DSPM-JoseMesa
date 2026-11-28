import { IonApp, IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { heartOutline, searchOutline } from 'ionicons/icons';
import { Redirect, Route } from 'react-router-dom';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import './theme/global.css';

import { ToastProvider } from './components/Toast';
import { PrefsProvider } from './context/PrefsContext';
import FavoritesPage from './pages/FavoritesPage';
import SearchPage from './pages/SearchPage';

setupIonicReact({ mode: 'ios' });

const App: React.FC = () => (
  <IonApp>
    <PrefsProvider>
      <ToastProvider>
        <IonReactRouter>
          <IonTabs>
            <IonRouterOutlet>
              <Route exact path="/buscar" component={SearchPage} />
              <Route exact path="/favoritos" component={FavoritesPage} />
              <Route exact path="/"><Redirect to="/buscar" /></Route>
            </IonRouterOutlet>
            <IonTabBar slot="bottom">
              <IonTabButton tab="buscar" href="/buscar"><IonIcon icon={searchOutline} /><IonLabel>Buscar</IonLabel></IonTabButton>
              <IonTabButton tab="favoritos" href="/favoritos"><IonIcon icon={heartOutline} /><IonLabel>Favoritos</IonLabel></IonTabButton>
            </IonTabBar>
          </IonTabs>
        </IonReactRouter>
      </ToastProvider>
    </PrefsProvider>
  </IonApp>
);

export default App;
