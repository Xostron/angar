import { Outlet } from 'react-router-dom';
import Header from './widgets/header';
import Footer from './widgets/footer';
import './App.css';
import ModalManager from './widgets/modals/modal_manager';
import NotificationContainer from './shared/ui/notification';
import HistoryBar from './widgets/history_bar';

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
      <HistoryBar />
    </main>
  );
};

export default App;
