import { useState, useEffect } from 'react';
import InputNum from '@src/shared/ui/input';
import Switch from '@src/shared/ui/button/switch';
import Select from '@src/shared/ui/select';
import style from './style.module.css';
import Button from '@src/shared/ui/button/btn';
import useModalStore from '@src/entities/store/modal';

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
  let v = el?.value ?? el?.factory ?? '';
  if (el?.arrV?.length) v = el?.value?.[0] ?? el?.factory?.[0] ?? '';
  const [value, setValue] = useState(v);
  //   console.log(12, el._code, v, value);
  // console.log(el)
  const open = useModalStore((s) => s.open);

  useEffect(() => {
    setValue(v);
  }, [typeStg, v]);

  switch (el.field) {
    case 'input':
      //   console.log(11, el);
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
    case 'more':
      //   console.log(11, el);
      const icon =
        value <= 1 ? '/icon/indicator/plus.svg' : '/icon/indicator/next.svg';
      const iconSize = value <= 1 ? 22 : 38;
      const styl =
        value <= 1
          ? {
              backgroundColor: 'var(--c-blue-darker)',
              color: 'var(--c-white)',
            }
          : {
              backgroundColor: 'var(--c-blue-darker80)',
              color: 'var(--c-blue-darker)',
            };
      const label = value <= 1 ? '' : value;
      return (
        <div className={style.field_more} data-size={length}>
          <Button
            label={label}
            onClick={() => {
              open('settingIdle', { data: el });
            }}
            variant="idle_more"
            icon={icon}
            iconSize={iconSize}
            styl={styl}
            cls=""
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
