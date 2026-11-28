import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react';
import { cameraOutline, mapOutline, storefrontOutline, timeOutline } from 'ionicons/icons';
import { Redirect, Route } from 'react-router-dom';
import CameraPage from './CameraPage';
import HistoryPage from './HistoryPage';
import MapPage from './MapPage';
import PlacesPage from './PlacesPage';

const Tabs: React.FC = () => (
  <IonTabs>
    <IonRouterOutlet>
      <Route exact path="/tabs/mapa" component={MapPage} />
      <Route exact path="/tabs/historial" component={HistoryPage} />
      <Route exact path="/tabs/lugares" component={PlacesPage} />
      <Route exact path="/tabs/foto" component={CameraPage} />
      <Route exact path="/tabs"><Redirect to="/tabs/mapa" /></Route>
    </IonRouterOutlet>
    <IonTabBar slot="bottom">
      <IonTabButton tab="mapa" href="/tabs/mapa"><IonIcon icon={mapOutline} /><IonLabel>Mapa</IonLabel></IonTabButton>
      <IonTabButton tab="historial" href="/tabs/historial"><IonIcon icon={timeOutline} /><IonLabel>Historial</IonLabel></IonTabButton>
      <IonTabButton tab="lugares" href="/tabs/lugares"><IonIcon icon={storefrontOutline} /><IonLabel>Lugares</IonLabel></IonTabButton>
      <IonTabButton tab="foto" href="/tabs/foto"><IonIcon icon={cameraOutline} /><IonLabel>Foto</IonLabel></IonTabButton>
    </IonTabBar>
  </IonTabs>
);

export default Tabs;
