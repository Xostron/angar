import ScrollGrid from '@src/shared/ui/scroll_grid';
import { useParams } from 'react-router-dom';
import Outdoor from '@src/widgets/outdoor';
import Sidebar from '@src/shared/ui/sidebar';
import Indoor from '@src/widgets/aside_indoor';
import AsideAlarm from '../../widgets/aside_alarm';
import useEquipStore from '@src/entities/store/equipment';
import defSection from './content';
import stl from '../main/style.module.css';

// Склад: карточки секций
const SectionPage = () => {
  const { buildingId: idB, sectionId: idS } = useParams();

  //   Тип склада
  const bType = useEquipStore((s) => s.getBld(idB)?.type);
  const Sec = defSection?.[bType];

  return (
    <main className={stl.main}>
      <Sidebar>
        <Outdoor />
        <AsideAlarm idB={idB} />
      </Sidebar>

      {Sec && <Sec idB={idB} idS={idS} />}

      <Sidebar type="right">
        <Indoor idB={idB} />
      </Sidebar>
    </main>
  );
};

export default SectionPage;
