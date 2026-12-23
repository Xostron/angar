import { useEffect, useRef, useState } from 'react';
import useSocketStore from '@src/entities/store/socket';
import { get } from '@src/providers/api/service';
import style from './style.module.css';

/**
 * Системная информация о терминале (отдельный блок сайдбара):
 * статус сокет-подключения к API, код устройства, сетевые интерфейсы.
 * Данные берутся с самого PC (тот же origin, service-API).
 */
export default function TerminalInfo() {
  const socketOn = useSocketStore((s) => s.on);
  const [code, setCode] = useState('');
  const [net, setNet] = useState([]);
  // Защита от повторного запроса (в т.ч. StrictMode в dev)
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;

    get('config')
      .then((o) => setCode(o?.code ?? ''))
      .catch(() => {});

    get('net_info')
      .then((o) => {
        if (!o?.error && Array.isArray(o?.net)) setNet(o.net);
      })
      .catch(() => {});
  }, []);

  // Статус сокета
  let sockText = '—';
  let sockCls = style.muted;
  if (socketOn === true) {
    sockText = 'подключено';
    sockCls = style.ok;
  } else if (socketOn === false) {
    sockText = 'нет связи';
    sockCls = style.err;
  }

  return (
    <aside className={style.container}>
      <div className={style.row}>
        <span className={style.label}>API</span>
        <span className={`${style.value} ${sockCls}`}>{sockText}</span>
      </div>

      <div className={style.row}>
        <span className={style.label}>Код устройства</span>
        <span className={`${style.value} ${style.mono}`}>{code || '—'}</span>
      </div>

      {net.length > 0 && (
        <div className={style.ifaces}>
          {net.map((el) => (
            <div key={el.interface} className={style.iface}>
              <span className={style.ifaceHead}>
                <span
                  className={`${style.dot} ${
                    String(el.state).toLowerCase() === 'up'
                      ? style.dotUp
                      : style.dotDown
                  }`}
                />
                {el.interface}
                <span className={style.state}>{el.state || '—'}</span>
              </span>
              <span className={`${style.mono} ${style.mac}`}>
                {el.mac || '--'}
              </span>
              <span className={`${style.mono} ${style.ip}`}>
                {el.ip || '--'}
              </span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
