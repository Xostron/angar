import { NavLink } from 'react-router-dom';
import style from '../style.module.css';

// Пункты навигации раздела «Сервис» (код = сегмент маршрута /service/:code)
const LISTS = [
  { code: '1', name: '1. Настройки сети' },
  { code: '3', name: '2. Управление ПО' },
  { code: '2', name: '3. Настройка PC' },
  { code: '4', name: '4. Управление PC' },
  { code: 'ping', name: 'Проверка связи' },
  { code: 'journal', name: 'Архив действий' },
];

export default function Nav({ current }) {
  return (
    <nav className={style.nav}>
      {LISTS.map((el) => (
        <NavLink
          key={el.code}
          to={`/service/${el.code}`}
          className={({ isActive }) =>
            `${style.navItem} ${isActive ? style.navItemActive : ''}`
          }
        >
          {el.name}
        </NavLink>
      ))}
      <NavLink
        to="/"
        className={({ isActive }) =>
          `${style.navItem} ${isActive ? style.navItemActive : ''}`
        }
      >
        Выйти
      </NavLink>
    </nav>
  );
}
