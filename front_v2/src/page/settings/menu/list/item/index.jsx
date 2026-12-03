import { Link } from 'react-router-dom';
import style from '../../style.module.css';

//Элемент списка меню
export default function Item({ data, index, cls }) {
  const { name, icon, path } = data;
  const col = 6;
  const r = 2 + ~~(index / col);
  const c = 1 + (index % col);
  return (
    <Link
      to={path}
      //   style={{ gridArea: `${r}/${c}/${r + 1}/${c + 1}` }}
      className={cls ? cls : style.setm}
    >
      <img className={style.img} src={icon} />
      {name}
    </Link>
  );
}
