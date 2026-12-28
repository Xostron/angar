import Button from '@src/shared/ui/button/btn';
import InputNum from '@src/shared/ui/input';
import { useState, useEffect, Fragment } from 'react';
import style from '../style.module.css';
import useAuthStore from '@src/entities/store/auth';
// чек-бокс - управление вентилятором
/**
 *
 * @param {*} active В ручном режиме
 * @param {*} state Состояние вентилятора
 * @param {*} sel Выбранная радиокнопка
 * @param {*} change Переключение радиокнопок
 * @returns
 */
export default function Field({ data }) {
  const {
    title,
    obj,
    moreValue,
    delRowSettingAu,
    setSettingAu,
    sendSettingAu,
    fnNo,
    fnYes,
    markCode,
  } = data;
  const isAuth = useAuthStore((s) => s.isAuth);
  const setVal = (value, _code, idx, arrV) =>
    setSettingAu({ value, ...obj, _code, idx, arrV });

  const [refresh, setRefresh] = useState(false);
  return (
    <div>
      <div className={style.field}>
        <span className={style.field_head}>Начало</span>
        <span>Конец</span>
        <span></span>

        {moreValue.begin.map((el, i) => (
          <Fragment key={i + el}>
            <ItemInput
              code={markCode + '.begin'}
              v={el}
              setVal={setVal}
              idx={i}
              arrV={moreValue.begin}
              disabled={!isAuth}
            />
            <ItemInput
              // key={'b' + i + moreValue.end[i]}
              code={markCode + '.end'}
              v={moreValue.end[i]}
              setVal={setVal}
              idx={i}
              arrV={moreValue.end}
              disabled={!isAuth}
            />
            <Button
              variant="trash"
              icon="/icon/indicator/trash.svg"
              onClick={() => del(i)}
              disabled={!isAuth}
            />
          </Fragment>
        ))}
      </div>
      <Button
        disabled={!isAuth}
        variant="sensor_more"
        label="Добавить период"
        onClick={add}
      />
    </div>
  );

  function add() {
    moreValue.begin.push('00:00');
    moreValue.end.push('00:00');
    setVal(
      '00:00',
      markCode + '.begin',
      moreValue.begin.length - 1,
      moreValue.begin,
    );
    setVal('00:00', markCode + '.end', moreValue.end.length - 1, moreValue.end);
    setRefresh((p) => !p);
  }
  // Удаление строк
  function del(idx) {
    moreValue.begin.splice(idx, 1);
    moreValue.end.splice(idx, 1);
    // Если осталась последняя строка - обнуляем ее
    if (!moreValue?.begin?.length) {
      moreValue.begin.push('00:00');
      moreValue.end.push('00:00');
    }

    setRefresh((p) => !p);
    delRowSettingAu({ ...obj, _code: markCode + '.begin' }, moreValue);
  }
}

function ItemInput({ v, setVal, code, idx, arrV, disabled }) {
  const [value, setValue] = useState(v);

  return (
    <InputNum
      type="time"
      value={value}
      size="idle"
      setValue={(val) => {
        setValue(val);
        // console.log(22, val, code, idx, arrV)
        setVal(val, code, idx, arrV);
      }}
      disabled={disabled}
    />
  );
}
