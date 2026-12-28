import { useState } from 'react';
import style from './style.module.css';
import Usual from '../usual';

export default function Hide({ el, typeStg, isAuth }) {
  const [isOpen, setIsOpen] = useState(false);
  const { icon, name, list, typeCard, group } = el;

  const { firstItem, restItems } = splitHideValues(el.hideValue, group);
  const hasMore = restItems.length > 0;
  const toggleOpen = () => {
    if (hasMore) setIsOpen((prev) => !prev);
  };

  return (
    <div className={style.container}>
      <div className={style.header}>
        <div
          className={style.name}
          onClick={toggleOpen}
          style={{ cursor: hasMore ? 'pointer' : 'default' }}
        >
          {icon && <img width="32" height="32" src={icon} alt="" />}
          <span>{name}</span>
          {hasMore && (
            <img
              width="24"
              height="24"
              src="/icon/indicator/arrow_left.svg"
              alt=""
              className={`${style.arrow} ${isOpen ? style.arrowOpen : ''}`}
            />
          )}
        </div>
        <div className={style.list}>
          {!!list?.length &&
            list.map((elVal, i) => (
              <Field key={i} el={elVal} typeStg={typeStg} isAuth={isAuth} />
            ))}
        </div>
      </div>

      {!!group?.length && (
        <div className={style.group}>
          {/* Первый элемент виден всегда */}

          <Usual
            el={firstItem}
            typeStg={typeStg}
            isAuth={isAuth}
            defCSS="hide"
          />

          {/* Остальные элементы плавно раскрываются */}
          {hasMore && (
            <div
              className={`${style.collapseWrapper} ${isOpen ? style.open : ''}`}
            >
              <div className={style.collapseInner}>
                {restItems.map((elG, i) => (
                  <Usual
                    key={i + 1}
                    el={elG}
                    typeStg={typeStg}
                    isAuth={isAuth}
                    defCSS="hide"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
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

function splitHideValues(hideValue = {}, list = []) {
  const r = { firstItem: null, restItems: [] };
  list.forEach((el, i) => {
    if (isShallowEqual(hideValue, el.hideValue)) {
      r.firstItem = el;
      return;
    }
    r.restItems.push(el);
  });
  return r;
}

// Сравнение простых объектов
function isShallowEqual(obj1, obj2) {
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) return false;

  return keys1.every(
    (key) => Object.hasOwn(obj2, key) && obj1[key] == obj2[key],
  );
}
