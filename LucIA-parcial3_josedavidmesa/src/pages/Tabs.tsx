import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react';
import { listOutline, mapOutline, personCircleOutline } from 'ionicons/icons';
import { Redirect, Route } from 'react-router-dom';
import MapPage from './MapPage';
import Profile from './Profile';
import Reports from './Reports';

const Tabs: React.FC = () => (
  <IonTabs>
    <IonRouterOutlet>
      <Route exact path="/tabs/mapa" component={MapPage} />
      <Route exact path="/tabs/reportes" component={Reports} />
      <Route exact path="/tabs/perfil" component={Profile} />
      <Route exact path="/tabs"><Redirect to="/tabs/mapa" /></Route>
    </IonRouterOutlet>
    <IonTabBar slot="bottom">
      <IonTabButton tab="mapa" href="/tabs/mapa"><IonIcon icon={mapOutline} /><IonLabel>Mapa</IonLabel></IonTabButton>
      <IonTabButton tab="reportes" href="/tabs/reportes"><IonIcon icon={listOutline} /><IonLabel>Reportes</IonLabel></IonTabButton>
      <IonTabButton tab="perfil" href="/tabs/perfil"><IonIcon icon={personCircleOutline} /><IonLabel>Perfil</IonLabel></IonTabButton>
    </IonTabBar>
  </IonTabs>
);

export default Tabs;
