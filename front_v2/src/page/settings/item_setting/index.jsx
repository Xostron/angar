import { useState, useEffect } from 'react';
import InputNum from '@src/shared/ui/input';
import style from './style.module.css';
import Switch from '@src/shared/ui/button/switch';

export default function ItemSetting({ el, typeStg, isAuth }) {
  // console.log(33, el);
  const { icon, name, list } = el;
  return (
    <div className={style.container}>
      <div className={style.name}>
        {icon && <img width="32" height="32" src={icon} alt="" />}
        <span>{name}</span>
      </div>
      <div className={style.list}>
        {!!list?.length &&
          list.map((elVal) => (
            <Field el={elVal} typeStg={typeStg} isAuth={isAuth} />
          ))}
      </div>
    </div>
  );
}

function Field({ el, typeStg, isAuth, length = '1' }) {
  // Значение поля
  const [value, setValue] = useState(el?.value ?? el?.factory ?? '');

  useEffect(() => {
    setValue(el?.value ?? el?.factory ?? '');
  }, [typeStg, el?.value]);

  switch (el.field) {
    case 'input':
      return (
        <div className={style.field}>
          <span className={style.factory}>
            {el.factory} {el?.unit ?? ''}
          </span>
          <InputNum
            data_size={length}
            size="notused"
            cls={style.inputStg}
            type={el.type}
            min={el.min}
            max={el.max}
            step={el.step}
            value={value}
            setValue={(v) => {
              setValue(v);
              el.setValue(v, el?.idX, el?.arrV);
            }}
            placeholder={0}
            unit={el.unit}
            disabled={!isAuth}
          />
        </div>
      );
    case 'switch':
      return (
        <div className={style.field}>
          <span className={style.factory}>
            {el.factory ? 'Вкл' : 'Выкл'} {el?.unit ?? ''}
          </span>
          <Switch
            value={value}
            setValue={(e) => {
              setValue((prev) => !prev);
              el.setValue(!value);
            }}
            disabled={!isAuth}
          />
        </div>
      );
    case 'choice':
      return (
        <div className={style.field}>
          <span className={style.factory}>
            {el.factory} {el?.unit ?? ''}
          </span>
        </div>
      );
    default:
      return (
        <div className={style.field}>
          <span className={style.factory}>
            {el.factory} {el?.unit ?? ''}
          </span>
        </div>
      );
  }
}
