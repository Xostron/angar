import { useMemo, useState } from 'react';
import Button from '@src/shared/ui/button/btn';
import { notification } from '@src/shared/ui/notification';
import useServiceStore from '@src/entities/store/service';
import useEquipStore from '@src/entities/store/equipment';
import { post } from '@src/providers/api/service';
import style from '../../style.module.css';

/**
 * Раздел «Проверка связи»: доступность устройств (модулей) по IP/домену.
 * Проверка выполняется адресно на выбранном терминале (req_ip).
 */
export default function Ping() {
  const reqIp = useServiceStore((s) => s.req_ip);
  const list = useEquipStore((s) => s.list) ?? [];
  const [status, setStatus] = useState({});
  const [custom, setCustom] = useState('');

  // Группировка по складам, дедупликация IP внутри группы
  const groups = useMemo(() => {
    return (list ?? [])
      .map((b) => {
        const seen = new Set();
        const rows = [];
        (b.mdl ?? []).forEach((m) => {
          const ip = m?.ip;
          if (!ip || seen.has(ip)) return;
          seen.add(ip);
          rows.push({ ip, port: m?.port });
        });
        rows.sort((a, b) =>
          a.ip.localeCompare(b.ip, undefined, { numeric: true }),
        );
        return { id: b._id, name: b.name || b.code, rows };
      })
      .filter((g) => g.rows.length);
  }, [list]);

  const allIps = useMemo(() => {
    const set = new Set();
    groups.forEach((g) => g.rows.forEach((r) => set.add(r.ip)));
    return [...set];
  }, [groups]);

  const runCheck = (hosts) => {
    const arr = (Array.isArray(hosts) ? hosts : [hosts]).filter(Boolean);
    if (!arr.length) return;
    setStatus((s) => {
      const next = { ...s };
      arr.forEach((h) => (next[h] = { state: 'checking' }));
      return next;
    });
    post('ping', { hosts: arr }, reqIp)
      .then((r) => {
        const results = Array.isArray(r) ? r : [];
        setStatus((s) => {
          const next = { ...s };
          results.forEach((el) => {
            next[el.host] = {
              state: el.success ? 'online' : 'offline',
              time: el.time,
              message: el.message,
            };
          });
          return next;
        });
      })
      .catch((e) => {
        setStatus((s) => {
          const next = { ...s };
          arr.forEach((h) => delete next[h]);
          return next;
        });
        notification.error(e.message || 'Ошибка проверки связи', {
          errorId: e.id,
        });
      });
  };

  const checkCustom = () => {
    const host = custom?.trim();
    if (!host) return notification.warning('Укажите IP адрес или домен');
    runCheck(host);
  };

  return (
    <div className={style.card}>
      <div className={style.title}>Проверка связи</div>
      <div className={style.row}>
        <Button label="Проверить все" onClick={() => runCheck(allIps)} />
        <input
          className={style.input}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="192.168.1.100 или example.com"
        />
        <Button label="Проверить" onClick={checkCustom} />
      </div>

      {custom && status[custom.trim()] && (
        <div className={style.listItem} style={{ gridTemplateColumns: '1fr auto' }}>
          <span className={style.mono}>{custom.trim()}</span>
          <Status st={status[custom.trim()]} />
        </div>
      )}

      {groups.length === 0 && (
        <div className={style.hint}>Нет устройств для проверки</div>
      )}

      {groups.map((g) => (
        <div key={g.id} style={{ marginTop: 12 }}>
          <div className={style.title} style={{ fontSize: 16 }}>
            {g.name}
          </div>
          <div className={style.list}>
            {g.rows.map((row) => (
              <div
                key={row.ip}
                className={style.listItem}
                style={{ gridTemplateColumns: '1.4fr 1.6fr auto' }}
              >
                <span className={style.mono}>
                  {row.ip}
                  {row.port ? `:${row.port}` : ''}
                </span>
                <Status st={status[row.ip]} />
                <Button label="Проверить" onClick={() => runCheck(row.ip)} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Отображение статуса проверки
function Status({ st }) {
  if (!st) return <span className={style.hint}>—</span>;
  if (st.state === 'checking') return <span className={style.hint}>проверка...</span>;
  if (st.state === 'online')
    return (
      <span className={style.ok}>
        доступен{st.time != null ? `, ${st.time} мс` : ''}
      </span>
    );
  return <span className={style.err}>{st.message || 'недоступен'}</span>;
}
