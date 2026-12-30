import { useMemo } from 'react';
import useInputStore from '@src/entities/store/input';
import useEquipStore from '@src/entities/store/equipment';
import useRemoteStore from '@src/entities/store/remote';
import ScrollGrid from '../../shared/ui/scroll_grid';
import Outdoor from '../../widgets/outdoor';
import TerminalInfo from '../../widgets/outdoor/terminal_info';
import Bcard from '@src/widgets/bcard';
import style from './style.module.css';

// Начальная страница: карточки локальных и связанных удалённых складов
const MainPage = () => {
  const bCard = useInputStore((s) => s?.input?.bCard);
  const remoteList = useEquipStore((s) => s.remote);
  const remoteBuildings = useRemoteStore((s) => s.buildings);
  const remoteDevices = useRemoteStore((s) => s.devices);
  const arrB = Object.values(bCard ?? {});
  const isCN = arrB.some((bld) => bld.type !== 'cold');

  const remoteCards = useMemo(
    () => (remoteList ?? [])
      .flatMap((device) =>
        (device.buildings ?? []).map((building) => ({
          ...building,
          bldId: building.bldId ?? building._id,
          deviceId: device._id,
          ip: device.ip,
          deviceOrder: Number(device.order) || 0,
          remote: true,
        })),
      )
      .sort((a, b) => a.deviceOrder - b.deviceOrder || (Number(a.order) || 0) - (Number(b.order) || 0)),
    [remoteList],
  );

  const sortedRemoteCards = useMemo(
    () => remoteCards.map((item) => ({
      ...item,
      data: remoteBuildings?.[item.bldId] ?? null,
      device: remoteDevices?.[item.deviceId] ?? null,
    })),
    [remoteCards, remoteBuildings, remoteDevices],
  );

  const mergedCards = useMemo(() => {
    const localCards = Object.values(bCard ?? {});
    return [
      ...localCards.map((data) => ({ kind: 'local', data })),
      ...sortedRemoteCards
        .filter((item) => !localCards.some((data) => String(data.idB) === String(item.bldId)))
        .map((item) => ({ kind: 'remote', data: item })),
    ].sort((a, b) => (Number(a.data?.order) || 0) - (Number(b.data?.order) || 0));
  }, [bCard, sortedRemoteCards]);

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
        {mergedCards.map(({ kind, data }) =>
          kind === 'remote' ? (
            <Bcard key={`remote-${data.deviceId}-${data.bldId}`} remoteItem={data} />
          ) : (
            <Bcard key={data?.idB} data={data} />
          ),
        )}
      </ScrollGrid>
    </main>
  );
};

export default MainPage;
