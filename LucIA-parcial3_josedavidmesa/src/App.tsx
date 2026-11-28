import { IonApp, IonRouterOutlet, IonSpinner, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Redirect, Route } from 'react-router-dom';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import './theme/global.css';

import { ToastProvider } from './components/Toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { ReportsProvider } from './context/ReportsContext';
import Login from './pages/Login';
import NewReport from './pages/NewReport';
import Register from './pages/Register';
import Tabs from './pages/Tabs';

setupIonicReact({ mode: 'ios' });

const Routes: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner-page"><IonSpinner name="crescent" /></div>;
  const guard = (C: React.ComponentType) => () => (user ? <C /> : <Redirect to="/login" />);

  return (
    <IonReactRouter>
      <IonRouterOutlet>
        <Route exact path="/login" render={() => (user ? <Redirect to="/tabs/mapa" /> : <Login />)} />
        <Route exact path="/register" render={() => (user ? <Redirect to="/tabs/mapa" /> : <Register />)} />
        <Route path="/tabs" render={guard(Tabs)} />
        <Route exact path="/nuevo-reporte" render={guard(NewReport)} />
        <Route exact path="/"><Redirect to="/tabs/mapa" /></Route>
      </IonRouterOutlet>
    </IonReactRouter>
  );
};

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <ReportsProvider>
        <LocationProvider>
          <ToastProvider>
            <Routes />
          </ToastProvider>
        </LocationProvider>
      </ReportsProvider>
    </AuthProvider>
  </IonApp>
);

export default App;
