import style from './style.module.css';
import Usual from '../usual';

export default function Group({ el, typeStg, isAuth }) {
  // console.log(33, el);
  const { icon, name, list, typeCard, group } = el;
  return (
    <div className={style.container}>
      <div className={style.header}>
        <div className={style.name}>
          {icon && <img width="32" height="32" src={icon} alt="" />}
          <span>{name}</span>
        </div>
        <div className={style.list}>
          {!!list?.length &&
            list.map((elVal, i) => (
              <Field key={i} el={elVal} typeStg={typeStg} isAuth={isAuth} />
            ))}
        </div>
      </div>

      <div className={style.group}>
        {!!group?.length &&
          group.map((elG, i) => (
            <Usual
              key={i}
              el={elG}
              typeStg={typeStg}
              isAuth={isAuth}
              defCSS="group"
            />
          ))}
      </div>
    </div>
  );
}

function Field({ el, typeStg, isAuth, length = '1' }) {
  return (
    <div className={style.field}>
      <span className={style.factory}>
        {el.factory} {el?.unit ?? ''}
      </span>
      <span className={style.factory}>{el?.name ?? ''}</span>
    </div>
  );
}
