import { useEffect } from 'react';
import Button from '@src/shared/ui/button/btn';
import { notification } from '@src/shared/ui/notification';
import useServiceStore from '@src/entities/store/service';
import { get } from '@src/providers/api/service';
import style from '../../style.module.css';

/**
 * Раздел «Настройки сети»: список интерфейсов, COM-порты, перезагрузка сети.
 * Запросы идут на тот же origin (страница открыта на самом PC).
 */
export default function Network() {
  const info = useServiceStore((s) => s.info);
  const ttyS = useServiceStore((s) => s.ttyS);
  const fetchNetInfo = useServiceStore((s) => s.fetchNetInfo);

  useEffect(() => {
    fetchNetInfo(true).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onReloadNet = () => {
    get('reload_net')
      .then(() => {
        notification.success('Перезагрузка сети запущена');
        fetchNetInfo(true).catch(() => {});
      })
      .catch((e) =>
        notification.error(e.message || 'Ошибка перезагрузки сети', {
          errorId: e.id,
        }),
      );
  };

  return (
    <div className={style.card}>
      <div className={style.title}>Настройка сети</div>
      <div className={style.row}>
        <Button label="Обновить список" onClick={() => fetchNetInfo()} />
        <Button label="Перезагрузка сети" onClick={onReloadNet} />
      </div>

      <div className={style.title} style={{ fontSize: 16 }}>
        Сетевые интерфейсы ({info?.length || 0})
      </div>
      <div className={style.list}>
        {info && !info.error ? (
          info.map((el, i) => (
            <div key={i} className={style.listItem}>
              <span>
                {el.interface} [{el.state}]
              </span>
              <span className={style.mono}>mac: {el.mac || '--'}</span>
              <span className={style.mono}>ip: {el.ip || '--'}</span>
              <span />
            </div>
          ))
        ) : (
          <div className={style.hint}>Нет доступных сетевых интерфейсов</div>
        )}
      </div>

      <hr className={style.hr} />

      <div className={style.title} style={{ fontSize: 16 }}>
        COM/USB ({ttyS?.length || 0})
      </div>
      <div className={style.list}>
        {ttyS && !ttyS.error ? (
          ttyS.map((el, i) => (
            <div key={i} className={style.listItem} style={{ gridTemplateColumns: '1fr' }}>
              <span className={style.mono}>
                [ {i} ]: {el.raw}
              </span>
            </div>
          ))
        ) : (
          <div className={style.hint}>Нет доступных устройств</div>
        )}
      </div>
    </div>
  );
}
