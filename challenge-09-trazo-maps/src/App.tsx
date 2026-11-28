import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Redirect, Route } from 'react-router-dom';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import './theme/global.css';

import { ToastProvider } from './components/Toast';
import { TrackerProvider } from './context/TrackerContext';
import Tabs from './pages/Tabs';

setupIonicReact({ mode: 'ios' });

const App: React.FC = () => (
  <IonApp>
    <TrackerProvider>
      <ToastProvider>
        <IonReactRouter>
          <IonRouterOutlet>
            <Route path="/tabs" component={Tabs} />
            <Route exact path="/"><Redirect to="/tabs/mapa" /></Route>
          </IonRouterOutlet>
        </IonReactRouter>
      </ToastProvider>
    </TrackerProvider>
  </IonApp>
);

export default App;
