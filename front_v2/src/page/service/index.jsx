import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import useServiceStore from '@src/entities/store/service';
import Nav from './nav';
import Network from './def/network';
import Soft from './def/soft';
import Config from './def/config/index';
import Pc from './def/pc';
import Ping from './def/ping';
import Journal from './def/journal/index';
import style from './style.module.css';

// Карта разделов: код маршрута -> компонент
const DEF = {
  1: Network,
  2: Config,
  3: Soft,
  4: Pc,
  ping: Ping,
  journal: Journal,
};

/**
 * Страница «Сервис»: управление терминалом PC.
 * Разделы: сеть, ПО, настройка PC, управление PC.
 */
export default function ServicePage() {
  const { type } = useParams();
  const reqIp = useServiceStore((s) => s.req_ip);
  const fetchNetInfo = useServiceStore((s) => s.fetchNetInfo);

  // Загрузка сетевой информации при открытии страницы
  useEffect(() => {
    fetchNetInfo(reqIp).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Content = DEF[type];

  return (
    <main className={style.main}>
      <div className={style.content}>
        {Content ? (
          <Content />
        ) : (
          <div className={style.card}>
            <span className={style.hint}>Раздел не найден</span>
          </div>
        )}
      </div>
      <Nav current={type} />
    </main>
  );
}
