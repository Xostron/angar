import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '@src/shared/ui/button/btn';
import Switch from '@src/shared/ui/button/switch';
import { notification } from '@src/shared/ui/notification';
import useServiceStore from '@src/entities/store/service';
import { get } from '@src/providers/api/service';
import style from '../../style.module.css';

// Строк лога в одном запросе
const LINES = 300;
// Период автообновления лога, мс
const PERIOD = 1000;

/**
 * Раздел «Управление ПО»: обновление, pm2 restart/flush, лог PC (pm2 logs).
 */
export default function Soft() {
  const reqIp = useServiceStore((s) => s.req_ip);
  const [text, setText] = useState('');
  const [auto, setAuto] = useState(false);
  const [loading, setLoading] = useState(false);
  const box = useRef(null);
  const busy = useRef(false);
  const autoRef = useRef(false);

  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  const toBottom = () => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  const fetchLog = useCallback(
    (scroll) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      get(`log?lines=${LINES}`, reqIp)
        .then((o) => {
          setText(o?.log ?? '');
          if (scroll) setTimeout(toBottom, 0);
        })
        .catch((e) => {
          const message = e?.message || 'Ошибка получения лога PC';
          setText(`[ошибка] ${message}`);
          if (!autoRef.current)
            notification.error(message, { errorId: e?.id });
        })
        .finally(() => {
          busy.current = false;
          setLoading(false);
        });
    },
    [reqIp],
  );

  useEffect(() => {
    fetchLog(true);
  }, [fetchLog]);

  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => fetchLog(true), PERIOD);
    return () => clearInterval(timer);
  }, [auto, fetchLog]);

  const run = (code, okText) => {
    get(code, reqIp)
      .then(() => notification.success(okText))
      .catch((e) =>
        notification.error(e.message || `Ошибка: ${code}`, { errorId: e.id }),
      );
  };

  return (
    <div className={style.card}>
      <div className={style.title}>Управление ПО</div>
      <div className={style.row}>
        <Button
          label="Обновить ПО"
          onClick={() => run('upt_soft', 'Обновление ПО запущено')}
        />
        <Button
          label="Перезапуск PM2"
          onClick={() =>
            run('pm2/restart', 'Команда pm2 restart запущена (10-20 сек)')
          }
        />
        <Button
          label="Очистка логов PM2"
          onClick={() => run('pm2/flush', 'Команда pm2 flush запущена')}
        />
      </div>

      <hr className={style.hr} />

      <div className={style.title} style={{ fontSize: 16 }}>
        Лог PC (pm2 logs)
      </div>
      <div className={style.row}>
        <Button
          label={loading ? 'Загрузка...' : 'Обновить'}
          onClick={() => fetchLog(true)}
        />
        <Button label="Вниз" onClick={toBottom} />
        <Button label="Очистить" onClick={() => setText('')} />
        <Switch value={auto} setValue={() => setAuto((v) => !v)} />
        <span className={style.hint}>{auto ? 'Авто' : ''}</span>
      </div>
      <pre className={style.terminal} ref={box}>
        {text || 'Логи не получены'}
      </pre>
    </div>
  );
}
