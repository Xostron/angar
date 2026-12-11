import { Link, useLocation } from 'react-router-dom';
import style from '../../style.module.css';

//Элемент списка меню
export default function Item({ data, index, cls }) {
  const { name, icon, path } = data;
  const cur = useLocation().pathname;

  let cl = [];
  cls ? cl.push(cls) : cl.push(style.item);
  path == cur ? cl.push(style.active) : null;
  cl = cl.join(' ');
  return (
    <Link to={path} className={cl}>
      <img className={style.img} src={icon} />
      {name}
    </Link>
  );
}
