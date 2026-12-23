import { Outlet } from 'react-router-dom';
import Header from './widgets/header';
import Footer from './widgets/footer';
import './App.css';
import ModalManager from './widgets/modals/modal_manager';
import NotificationContainer from './shared/ui/notification';

const App = () => {
  return (
    <main className="app-layout">
      <Header />
      <div className="app-content">
        <Outlet />
      </div>
      <Footer />
      <ModalManager />
      <NotificationContainer />
    </main>
  );
};

export default App;
