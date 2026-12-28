import useInputStore from '@src/entities/store/input';
import ScrollGrid from '../../shared/ui/scroll_grid';
import Outdoor from '../../widgets/outdoor';
import TerminalInfo from '../../widgets/outdoor/terminal_info';
import Bcard from '@src/widgets/bcard';
import style from './style.module.css';

// Начальная страница: карточки складов
const MainPage = () => {
  const bCard = useInputStore((s) => s?.input?.bCard);
  const arrB = Object.values(bCard ?? {});
  const isCN = arrB.some((bld) => bld.type != 'cold');

  return (
    <main className={style.main}>
      <aside className={style.side}>
        <div className={style.top}>
          <Outdoor onOut={isCN} />
        </div>
        <div className={style.bottom}>
          <TerminalInfo />
        </div>
      </aside>
      <ScrollGrid size="bcard">
        {bCard &&
          Object.values(bCard).map((el) => <Bcard key={el?.idB} data={el} />)}
      </ScrollGrid>
    </main>
  );
};

export default MainPage;
