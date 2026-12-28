import List from './list';
import style from './style.module.css';

//Список настроек склада
/**
 * @param {object} props
 * @param {object} props.clsList
 * @param {object} props.clsItem
 * @param {string} props.type menu - страница меню
 * @returns
 */
export default function Menu({ type = 'menu' }) {
  return type === 'menu' ? (
    // Страница меню настроек
    <main className={style.setting_menu}>
      <List />
    </main>
  ) : (
    // Боковая панель настроек
    <List clsList={style.list_navmenu} clsItem={style.item_navmenu} />
  );
}
