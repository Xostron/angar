import ScrollGrid from '@src/shared/ui/scroll_grid';
import NavSec from './nav_sec';
import { useNavigate, useParams } from 'react-router-dom';
import Groups from './items';
import style from './style.module.css';
import Button from '@src/shared/ui/button/btn';
import useOutputStore from '@src/entities/store/output';
import useModalStore from '@src/entities/store/modal';

const SensorPage = () => {
  const { buildingId: idB, type: idS } = useParams();
  const navigate = useNavigate();
  const sendSens = useOutputStore((s) => s.sendSens);
  const openModal = useModalStore((s) => s.open);
  return (
    <main className={style.main}>
      <NavSec idB={idB} idS={idS} />
      <ScrollGrid size={`sensor`} onOk={open}>
        <Groups idB={idB} idS={idS} />
      </ScrollGrid>
    </main>
  );
  function open() {
    openModal('ConfirmAction', { fnYes: sendSens });
  }
};

export default SensorPage;
