import { useState, useEffect } from 'react';
import InputNum from '@src/shared/ui/input';
import Switch from '@src/shared/ui/button/switch';
import Select from '@src/shared/ui/select';
import usualStyle from './usual_style.module.css';
import groupStyle from './group_style.module.css';
import hideStyle from './hide_style.module.css';

const style = {
  usual: usualStyle,
  group: groupStyle,
  hide: hideStyle,
};

export default function Usual({
  el = {},
  typeStg,
  isAuth,
  defCSS = 'usual',
  maxLenName = 4,
}) {
  //   console.log(33, el);
  const { icon, name = '', list = [], typeсard = '' } = el ?? {};
  //  Изменение ширины карточкаи в зависимости от:
  // 1. Для любых карточке: Карточка не имеет изменяемы параметров настроек, просто текст
  let width = !list?.length ? '100%' : '';
  // 2. Для групповых карточек: Имя карточки содержит более 4 слов в названии (njkmrj)
  if (defCSS == 'group')
    width = name.split(' ').length > maxLenName ? '100%' : width;
  return (
    <div className={style[defCSS].container} style={{ width }}>
      <div className={style[defCSS].name} style={{ maxWidth: width }}>
        {icon && <img width="32" height="32" src={icon} alt="" />}
        <span>{name}</span>
      </div>
      <div className={style[defCSS].list} data-size={list.length}>
        {!!list?.length &&
          list.map((elVal, i) => (
            <Field
              key={el?.code}
              el={elVal}
              typeStg={typeStg}
              isAuth={isAuth}
              length={list.length}
              defCSS={defCSS}
            />
          ))}
      </div>
    </div>
  );
}

function fnV(el, typeStg) {
  // Значение поля
  let v = false;
  if (typeStg == 'tuneup') v = false;
  else {
    if (el.field !== 'choice') {
      v = el?.value ?? el?.factory ?? '';
    } else {
      v = el.list.find((item) => item.code == el.value);
    }
  }
  return v;
}

function Field({ el, typeStg, isAuth, length = '1', defCSS }) {
  const [value, setValue] = useState(fnV(el, typeStg));
  useEffect(() => {
    const v = fnV(el, typeStg);
    setValue(v);
  }, [typeStg]);

  switch (el.field) {
    case 'input':
      return (
        <div className={style[defCSS].field} data-size={length}>
          <span className={style[defCSS].factory}>
            {el.factory} {el?.unit ?? ''}
          </span>
          <InputNum
            data_size={length}
            size="notused"
            cls={style[defCSS].inputStg}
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
        <div className={style[defCSS].field} data-size={length}>
          <span className={style[defCSS].factory}>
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
        <div className={style[defCSS].field} data-size={length}>
          <span className={style[defCSS].factory}>
            {el.factory?.[0] ?? el.factory}
          </span>
          <Select
            stl={{ width: '200px' }}
            value={value}
            setValue={(a) => {
              setValue(a);
              el.setValue(a.code);
            }}
            list={el.list}
            disabled={!isAuth}
          />
        </div>
      );
    case 'valve':
      //   console.log(123, el);
      return (
        <div className={style[defCSS].field} data-size={length}>
          <span className={style[defCSS].factory}>
            {el.factory} {el?.unit ?? ''}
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
    default:
      return (
        <div className={style[defCSS].field} data-size={length}>
          <span className={style[defCSS].factory}>
            {el.factory} {el?.unit ?? ''}
          </span>
          <span className={style[defCSS].factory}>{el?.name ?? ''}</span>
        </div>
      );
  }
}
