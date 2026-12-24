import style from './style.module.css';
import dictSensor from '@src/shared/dict/icon_sensor';
import { Sensor } from './sensor';
import { SensorPui } from './pui';
import Button from '@src/shared/ui/button/btn';
import useModalStore from '@src/entities/store/modal';

/**
 * Карточка с датчиками
 * @param {object} props
 * @param {object} props.data Данные о подгруппе датчиков, например "Температура продукта"
 * @returns
 */
export default function Subgroup({ data, idB }) {
  const { code, title, list } = data;
  const openModal = useModalStore((s) => s.open);
  return (
    <article className={style.subgroup}>
      <div className={style.title}>
        <img src={dictSensor?.[code]} alt={code} />
        <span>{title}</span>
      </div>

      <div className={style.subitems} style={{ height: '340px' }}>
        {list
          .sort((a, b) => a?.order - b?.order)
          .slice(0, 2)
          .map((el, i) =>
            code == 'pui' ? (
              <SensorPui key={i} el={el} idB={idB} />
            ) : (
              <Sensor key={i} el={el} code={code} idB={idB} />
            ),
          )}
        {list.length > 2 && (
          <Button
            variant="sensor_more"
            label={`+${list.length - 2}`}
            icon="/icon/indicator/next.svg"
            onClick={open}
          />
        )}
      </div>
    </article>
  );

  //   Открыть модальное окно
  function open() {
    openModal('sensor', { list, idB, title, code });
  }
}
