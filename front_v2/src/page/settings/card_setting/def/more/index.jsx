import { useState, useEffect } from 'react';
import InputNum from '@src/shared/ui/input';
import Switch from '@src/shared/ui/button/switch';
import Select from '@src/shared/ui/select';
import style from './style.module.css';

export default function More({ el = {}, typeStg, isAuth }) {
//   console.log(33, el);
  const { icon = '', name = '', list = [], typeсard = '' } = el ?? {};

  return (
    <div className={style.container}>
      <div className={style.name}>
        {icon && <img width="32" height="32" src={icon} alt="" />}
        <span>{name}</span>
      </div>
      <div className={style.list} data-size={list.length}>
        {!!list?.length &&
          list.map((elVal, i) => (
            <Field
              key={i}
              el={elVal}
              typeStg={typeStg}
              isAuth={isAuth}
              length={list.length}
            />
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
  //   console.log(11, el);
  switch (el.field) {
    case 'input':
      return (
        <div className={style.field} data-size={length}>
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
        <div className={style.field} data-size={length}>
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
      const v = el.list.find((item) => item.code == el.value);
      return (
        <div className={style.field} data-size={length}>
          <span className={style.factory}>{el.factory?.[0] ?? el.factory}</span>
          <Select
            stl={{ width: '200px' }}
            value={v}
            setValue={(a) => el.setValue(a.code)}
            list={el.list}
            disabled={!isAuth}
          />
        </div>
      );
    default:
      return (
        <div className={style.field} data-size={length}>
          <span className={style.factory}>
            {el.factory} {el?.unit ?? ''}
          </span>
          <span className={style.factory}>{el?.name ?? ''}</span>
        </div>
      );
  }
}
