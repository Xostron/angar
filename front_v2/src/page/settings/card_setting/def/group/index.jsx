import style from './style.module.css';
import Usual from '../usual';
const _MAX_LEN_NAME = 6;

export default function Group({ el, typeStg, isAuth }) {
//   console.log(33, el);
  const { icon, name, list, typeCard, group } = el;
  //  Изменение ширины карточкаи в зависимости от:
  // 1. Имя карточки содержит более 4 слов в названии
  const width = maxLenNameGroup(group) ? '100%' : '';
  return (
    <div className={style.container} style={{ width }}>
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
              maxLenName={_MAX_LEN_NAME}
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

function maxLenNameGroup(group) {
  if (!group?.length) return false;
  return group.some((el) => el.name.split(' ').length > _MAX_LEN_NAME);
}
