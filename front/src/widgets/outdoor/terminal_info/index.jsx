import { useEffect, useRef, useState } from 'react';
import useSocketStore from '@src/entities/store/socket';
import useEquipStore from '@src/entities/store/equipment';
import { get } from '@src/providers/api/service';
import style from './style.module.css';

/**
 * Системная информация о терминале (отдельный блок сайдбара):
 * статус сокет-подключения к API, код устройства, сетевые интерфейсы.
 * Данные берутся с самого PC (тот же origin, service-API).
 */
export default function TerminalInfo() {
  const socketOn = useSocketStore((s) => s.on);
  const apiInfo = useEquipStore((s) => s.apiInfo);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState('');
  const [net, setNet] = useState([]);

  // Защита от повторного запроса (в т.ч. StrictMode в dev)
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;

    get('config')
      .then((o) => {
        setCode(o?.code ?? '');
        setMode(o?.mode ?? '');
      })
      .catch(() => {});

    get('net_info')
      .then((o) => {
        if (!o?.error && Array.isArray(o?.net)) setNet(o.net);
      })
      .catch(() => {});
  }, []);

  // Версии сервера: back | front (как в прежней панели)
  const versions =
    apiInfo?.back || apiInfo?.front
      ? `(b${apiInfo?.back || '--'} | f${apiInfo?.front || '--'})`
      : '';

  return (
    <aside className={style.container}>
      <div className={style.row}>
        <span className={style.label}>
          API
          <span className={` ${style.value} ${style.mono}`}>
            {' '}
            {code || '—'}
          </span>
          {versions && <span className={style.ver}> {versions}</span>}
          {mode && mode !== 'PROD' && (
            <span className={`${style.value} ${style.mode}`}> {mode}</span>
          )}
        </span>
        <span
          className={`${style.dot} ${socketOn ? style.dotUp : style.dotDown}`}
        />
      </div>

      {net.length > 0 && (
        <div className={style.ifaces}>
          {net.map((el) => {
            const up = String(el.state).toLowerCase() === 'up';
            const ipMode =
              el.method === 'auto'
                ? 'DHCP'
                : el.method === 'manual'
                  ? 'Static'
                  : null;
            return (
              <div key={el.interface} className={style.iface}>
                <span className={style.ifaceHead}>
                  {el.interface}
                  <span className={`${style.mono} ${style.mac}`}>
                    {el.mac || '--'}
                  </span>
                  <span
                    className={`${style.dot} ${
                      up ? style.dotUp : style.dotDown
                    }`}
                  />
                </span>
                {el.ip && (
                  <span className={style.net}>
                    <span className={`${style.mono} ${style.ip}`}>{el.ip}</span>
                    {ipMode && <span className={style.ipMode}>{ipMode}</span>}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
