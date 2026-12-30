import { useState } from 'react';
import { Link } from 'react-router-dom';
import useRemoteStore from '@src/entities/store/remote';
import useAuthStore from '@src/entities/store/auth';
import TextIcEquip from '@src/shared/ui/text/equipment_icon';
import IncidentInline from '@src/shared/ui/incident/inline';
import TextSensRow from '@src/shared/ui/text/sensor_row';
import HeadBcard from './head_bcard';
import SensGroup from '../../entities/sens_group';
import style from './style.module.css';

/** Общая карточка склада; remoteItem задаётся для удалённых складов. */
const Bcard = ({ data, remoteItem }) => {
  const [isOpen, setIsOpen] = useState(false);
  const remoteData = useRemoteStore((s) =>
    remoteItem ? s.buildings?.[remoteItem.bldId] : null,
  );
  const device = useRemoteStore((s) =>
    remoteItem ? s.devices?.[remoteItem.deviceId] : null,
  );
  const access = useAuthStore((s) => s.access) || localStorage.getItem('access');
  const name = useAuthStore((s) => s.name) || localStorage.getItem('name') || '';
  const cardData = remoteItem
    ? {
        ...remoteData,
        idB: remoteItem.bldId,
        name: remoteData?.name || remoteItem.name,
        code: remoteData?.code || remoteItem.code,
        type: remoteData?.type || remoteItem.type || 'normal',
      }
    : data;
  const isConnected = device?.status === true;
  const title = cardData?.name || 'Удалённый склад';
  const remoteUrl = `http://${remoteItem?.ip}/building/${encodeURIComponent(remoteItem?.bldId ?? '')}${
    access
      ? `?access=${encodeURIComponent(access)}&name=${encodeURIComponent(name)}`
      : ''
  }`;

  const content = (
    <>
      <HeadBcard
        data={
          remoteItem
            ? {
                ...cardData,
                mode: isConnected
                  ? remoteData
                    ? (remoteData.sidesect?.start ? 'Вкл.' : 'Выкл.')
                    : 'Нет данных'
                  : (device?.description || 'Подключение...'),
              }
            : cardData
        }
      />

      {remoteItem ? (
        <>
          <TextSensRow name="Продукт" value={remoteData?.product?.name} />
          <TextSensRow name="Режим" value={remoteData?.automode?.name || remoteData?.mode} />
          <TextIcEquip name="Вентиляция" value={remoteData?.fan} />
          <SensGroup sensor={remoteData?.sensor} />
          <IncidentInline msg={remoteData?.achieve?.[0]?.msg} />
        </>
      ) : (
        <>
          <TextSensRow name="Продукт" value={cardData?.product?.name} />
          <TextSensRow name="Режим" value={cardData?.automode?.name} />
          <TextIcEquip name="Вентиляция" value={cardData?.fan} />
          <SensGroup sensor={cardData?.sensor} />
          <IncidentInline msg={cardData?.achieve?.[0]?.msg} />
        </>
      )}
    </>
  );

  return (
    <>
      {remoteItem ? (
        <div
          className={`${style.container} ${style.remoteCard} ${!isConnected ? style.offline : ''}`}
          role="button"
          tabIndex={isConnected ? 0 : -1}
          onClick={() => isConnected && setIsOpen(true)}
          onKeyDown={(event) => {
            if (isConnected && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault();
              setIsOpen(true);
            }
          }}
          aria-disabled={!isConnected}
          title={isConnected ? `Открыть ${title}` : device?.description || 'Подключение к удалённому складу'}
        >
          {content}
        </div>
      ) : (
        <Link className={style.container} to={`/building/${cardData.idB}`}>
          {content}
        </Link>
      )}

      {remoteItem && isOpen && (
        <div
          className={style.remoteDialog}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onMouseDown={(event) => event.target === event.currentTarget && setIsOpen(false)}
        >
          <iframe className={style.remoteFrame} src={remoteUrl} title={title} />
          <button
            type="button"
            className={style.remoteClose}
            onClick={() => setIsOpen(false)}
            aria-label="Закрыть удалённый склад"
            title="Закрыть"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
};

export default Bcard;
