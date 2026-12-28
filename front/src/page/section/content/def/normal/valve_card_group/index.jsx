import useInputStore from '@src/entities/store/input';
import ValveCard from '@src/entities/valve_card';
import style from './style.module.css';

function ValveCardGroup({ idB, idS }) {
  const valve = useInputStore((s) => s?.input?.innerSec?.[idB]?.[idS]?.valve);
  return (
    <section className={style.container}>
      <span>Клапана</span>
      <div className={style.content}>
        {!!valve?.length &&
          valve
            .sort((a, b) => a?.type?.length - b?.type?.length)
            .map((el) => (
              <ValveCard key={el.valve[0]._id} data={el} idB={idB} idS={idS} />
            ))}
      </div>
    </section>
  );
}

export default ValveCardGroup;
