import { useState, useEffect, useReducer } from 'react';
import './style.css';
import useAuthStore from '@src/entities/store/auth';
import useModalStore from '@src/entities/store/modal';
import {
  useLocation,
  useMatches,
  useParams,
  useNavigate,
} from 'react-router-dom';
import useEquipStore from '@src/entities/store/equipment';
import Login from './login';
import useInputStore from '@src/entities/store/input';

// Тройной клик по часам -> переход на страницу «Сервис»
const CLICK = 3;
const DELTA_MS = 1000;

const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export default function Header() {
  const { buildingId: idB, type, sectionId: idS } = useParams();
  const [date] = useState(formatDate);
  const [time, setTime] = useState(formatTime);
  const [click, dispatch] = useReducer(clickReducer, { count: 0 });
  const navigate = useNavigate();

  const { title, subtitle } = useTitle(type, idB, idS);

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime), 1000);
    return () => clearInterval(id);
  }, []);

  // Тройной клик по часам -> страница «Сервис»
  useEffect(() => {
    if (click.ok) navigate('./service/1');
  }, [click, navigate]);

  return (
    <header className="header">
      <div className="header__logo" onClick={onReload} title="На главную">
        <img src="/icon/logo.svg" alt="Тента" width="104px" height="28px" />
      </div>
      <div className="header__buildings">
        <span className="header__buildings_title">{title}</span>
        <span className="header__buildings_subtitle">{subtitle}</span>
      </div>
      <div className="header__time" onClick={dispatch} title="Сервис (3 клика)">
        <span className="header__date">{date}</span>
        <span className="header__time-val">{time}</span>
      </div>
      <Login />
    </header>
  );
}

/**
 * Клик по логотипу: очистка кешей браузера и переход на главную с обходом кеша.
 * Cache Storage (SW/Workbox) чистим явно; HTTP-кеш обходим параметром-меткой.
 * @returns {Promise<void>}
 */
async function onReload() {
  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (e) {
    console.warn('Не удалось очистить кеш:', e);
  }
  // Полная перезагрузка на главную с обходом кеша
  const url = `/?_=${Date.now()}`;
  window.location.replace(url);
}

/**
 * Счётчик кликов по часам: 3 клика за 1000 мс -> ok=true.
 * @param {Object} prev Предыдущее состояние
 * @returns {Object} Текущее состояние
 */
function clickReducer(prev) {
  if (!prev.count) prev.date = new Date();
  prev.count++;
  if (prev.count < CLICK) return prev;
  const elapsed = new Date() - prev.date;
  if (elapsed <= DELTA_MS) return { ...prev, ok: true };
  prev.count = 0;
  prev.date = undefined;
  return prev;
}

function formatDate() {
  const d = new Date();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function useTitle(type, idB, idS) {
  const matches = useMatches();
  const getNameSetting = useEquipStore((s) => s.getNameSetting);
  const cmp = useEquipStore((s) => s?.list?.[0]?.company);
  const bld = useEquipStore((s) => s?.getBld(idB));
  const sect = idS ? bld?.section?.find((el) => el._id == idS) : null;
  console.log(23, idB, type, idS);
  //   const fct = useEquipStore((s) => s?.factory);
  // Находим последний совпавший маршрут, у которого есть handle.title
  const currentMatch = [...matches]
    .reverse()
    .find((match) => match.handle?.title);

  const baseTitle = currentMatch?.handle?.title || '';
  const settingName = getNameSetting(type);

  let title = settingName ? `${settingName}`.trim() : baseTitle;
  let subtitle = ``;

  switch (title) {
    case 'Мои склады':
      title = `${cmp?.name ?? ''}`;
      subtitle = baseTitle;
      break;
    case 'Склад':
      title = `${bld?.name ?? ''}`;
      subtitle = `Код склада: ${bld?.code}`;
      break;
    case 'Секция':
      title = `${bld?.name ?? ''}`;
      subtitle = `${sect?.name}`;
      break;
    default:
      subtitle = title;
      title = `${bld?.name ?? ''}`;
      break;
  }

  return { title, subtitle };
}
