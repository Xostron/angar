import ScrollGrid from '@src/shared/ui/scroll_grid';
import NavSec from './nav_sec';
import { useNavigate, useParams } from 'react-router-dom';
import style from './style.module.css';
import useOutputStore from '@src/entities/store/output';
import useModalStore from '@src/entities/store/modal';
import useEquipStore from '@src/entities/store/equipment';
import Subgroup from './items';
import { sensList } from './items/fn';

const SensorPage = () => {
  const { buildingId: idB, type: idS } = useParams();
  const sendSens = useOutputStore((s) => s.sendSens);
  const openModal = useModalStore((s) => s.open);
  const build = useEquipStore((s) => s.getBld(idB));
  const data = sensList(build, idS);

  return (
    <main className={style.main}>
      <NavSec idB={idB} idS={idS} />
      <ScrollGrid size={`sensor`} onOk={open}>
        {data.map((el, i) => (
          <Subgroup key={i} data={el} idB={idB} />
        ))}
      </ScrollGrid>
    </main>
  );
  function open() {
    openModal('ConfirmAction', { fnYes: sendSens });
  }
};

export default SensorPage;
