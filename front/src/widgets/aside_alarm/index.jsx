import useInputStore from '@src/entities/store/input';
import IncidentInline from '@src/shared/ui/incident/inline';
import IncidentJump from '@src/shared/ui/incident/jump';
import IncidentBox from '@src/entities/incident_box';
import { useNavigate } from 'react-router-dom';
import style from './style.module.css';

//   Левая боковая панель - аварии склада
function AsideAlarm({ idB }) {
  const navigate = useNavigate();
  //   Аварии авторежимов
  const notification = useInputStore(
    (s) => s?.alarm?.monit?.warning?.[idB]?.[0],
  );
  //   Критические аварии
  const alarm = useInputStore((s) => s?.alarm?.monit?.critical?.[idB]?.[0]);
  //   Сообщения достижений
  const achieve = useInputStore((s) => s?.alarm?.achieve?.[idB]?.[0]);
  //   Кол-во аварий
  const count = useInputStore((s) => s?.alarm?.count?.[idB]);
  return (
    <aside className={style.container}>
      <section className={style.incident}>
        {/* Аварии авторежима */}
        <IncidentBox
          type="notification"
          err={{ ...notification, code: notification?.order }}
        />
        {/* Аварии */}
        <IncidentBox type="alarm" err={alarm} />
        {/* Все аварии */}
        <IncidentJump count={count} min={2} onClick={fnJump} />
      </section>

      {/* Достижения */}
      <section className={style.achieve}>
        <IncidentInline msg={achieve?.msg} />
      </section>
    </aside>
  );

  function fnJump() {
    navigate(`/building/${idB}/signal`);
  }
}

export default AsideAlarm;
