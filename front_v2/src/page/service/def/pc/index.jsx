import { useEffect, useMemo, useState } from 'react';
import Button from '@src/shared/ui/button/btn';
import { notification } from '@src/shared/ui/notification';
import useServiceStore from '@src/entities/store/service';
import useEquipStore from '@src/entities/store/equipment';
import { get, post } from '@src/providers/api/service';
import style from '../../style.module.css';

/**
 * Раздел «Управление PC»: перезагрузка/выключение терминала, синхронизация
 * времени, установка часового пояса, закрытие браузера-киоска.
 * Все команды адресно на выбранный терминал (req_ip).
 */
export default function Pc() {
  const reqIp = useServiceStore((s) => s.req_ip);
  const apiInfo = useEquipStore((s) => s.apiInfo);
  const current = apiInfo?.timezone || '';

  const [zones, setZones] = useState([]);
  const [zone, setZone] = useState('');
  const [busy, setBusy] = useState(false);

  const zoneGroups = useMemo(() => {
    const groups = new Map();
    zones.forEach((el) => {
      const region = el.includes('/') ? el.split('/')[0] : 'Прочее';
      if (!groups.has(region)) groups.set(region, []);
      groups.get(region).push(el);
    });
    return [...groups.entries()];
  }, [zones]);

  const run = (code, okText, data) => {
    setBusy(true);
    return (data === undefined ? get(code, reqIp) : post(code, data, reqIp))
      .then(() => notification.success(okText))
      .catch((e) =>
        notification.error(e.message || `Ошибка: ${code}`, { errorId: e.id }),
      )
      .finally(() => setBusy(false));
  };

  const fetchZones = () => {
    get('timezone', reqIp)
      .then((o) => {
        const list = Array.isArray(o?.zones) ? o.zones : [];
        const cur = o?.current || current;
        setZones(list);
        setZone(list.includes(cur) ? cur : '');
      })
      .catch((e) =>
        notification.error(e.message || 'Ошибка получения часовых поясов', {
          errorId: e.id,
        }),
      );
  };

  useEffect(() => {
    fetchZones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSetZone = () => {
    if (!zone) return notification.warning('Выберите часовой пояс');
    if (zone === current)
      return notification.warning('Этот часовой пояс уже установлен');
    setBusy(true);
    post('timezone', { zone }, reqIp)
      .then((o) =>
        notification.success(
          `Часовой пояс установлен: ${o?.zone || zone}`,
        ),
      )
      .catch((e) =>
        notification.error(
          e.data?.error || e.message || 'Ошибка установки часового пояса',
          { errorId: e.id },
        ),
      )
      .finally(() => setBusy(false));
  };

  return (
    <div className={style.card}>
      <div className={style.title}>Управление PC</div>

      <div className={style.row}>
        <Button
          label="Перезагрузка PC"
          disabled={busy}
          onClick={() => run('reboot', 'Перезагрузка устройства запущена')}
        />
        <Button
          label="Выключение PC"
          disabled={busy}
          onClick={() => run('shutdown', 'Выключение устройства запущено')}
        />
      </div>

      <div className={style.row}>
        <Button
          label="Синхронизировать время (Интернет!)"
          disabled={busy}
          onClick={() => run('sync_time', 'Синхронизация времени завершена')}
        />
        <Button
          label="Перезагрузка браузера"
          disabled={busy}
          onClick={() => run('close_chrom', 'Закрытие браузера запущено')}
        />
      </div>

      <hr className={style.hr} />

      <div className={style.title} style={{ fontSize: 16 }}>
        Часовой пояс: <span className={style.mono}>{current || '—'}</span>
      </div>
      <div className={style.row}>
        <select
          className={style.select}
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          disabled={busy || !zones.length}
        >
          <option value="">— выберите часовой пояс —</option>
          {zoneGroups.map(([region, list]) => (
            <optgroup key={region} label={region}>
              {list.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <Button label="Установить часовой пояс" disabled={busy} onClick={onSetZone} />
        <Button
          label={busy ? 'Загрузка...' : 'Обновить список'}
          disabled={busy}
          onClick={fetchZones}
        />
      </div>
    </div>
  );
}
