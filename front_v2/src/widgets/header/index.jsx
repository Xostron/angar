import { useState, useEffect } from 'react';
import './style.css';
import useAuthStore from '@src/entities/store/auth';
import useModalStore from '@src/entities/store/modal';
import { useLocation, useMatches, useParams } from 'react-router-dom';
import useEquipStore from '@src/entities/store/equipment';
import Login from './login';
import useInputStore from '@src/entities/store/input';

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
  const { buildingId: idB, type } = useParams();
  const [date] = useState(formatDate);
  const [time, setTime] = useState(formatTime);

  const title = useTitle(type);

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="header">
      <div className="header__logo">
        <img src="/icon/logo.svg" alt="Тента" width="104px" height="28px" />
      </div>
      <div className="header__buildings">{title}</div>
      <div className="header__time">
        <span className="header__date">{date}</span>
        <span className="header__time-val">{time}</span>
      </div>
      <Login />
    </header>
  );
}

function formatDate() {
  const d = new Date();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function useTitle(type) {
  const matches = useMatches();
  const getNameSetting = useEquipStore((s) => s.getNameSetting);
  const fct = useEquipStore((s) => s?.factory);
  // Находим последний совпавший маршрут, у которого есть handle.title
  const currentMatch = [...matches]
    .reverse()
    .find((match) => match.handle?.title);

  const baseTitle = currentMatch?.handle?.title || '';
  const settingName = getNameSetting(type);

  const title = settingName ? `${settingName}`.trim() : baseTitle;

  return title;
}
