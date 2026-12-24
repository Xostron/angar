import { useState, useEffect } from 'react';
import useInputStore from '@src/entities/store/input';
import useOutputStore from '@src/entities/store/output';
import Button from '@src/shared/ui/button/btn';
import style from './style.module.css';
import { runTime } from '@src/shared/tool/time';
import Select from '@src/shared/ui/select';
import useEquipStore from '@src/entities/store/equipment';
import { sAutomode, sProduct } from '@src/shared/api/socket/emit';
import useAuthStore from '@src/entities/store/auth';
const dictAutomode = [
  { code: 'drying', name: 'Сушка' },
  { code: 'cooling', name: 'Хранение' },
  { code: 'defrost', name: 'Дефростация' },
];

const dictAm = {
  drying: 'Сушка',
  cooling: 'Хранение',
  defrost: 'Дефростация',
};
/**
 * Выключить склад
 * @param { idB } props
 * @returns
 */
function TurnOn({ idB, closeModal, refDialog }) {
  const isAuth = useAuthStore((s) => s.isAuth);
  // Список продуктов
  const listPrd = useEquipStore((s) => s.getBld(idB)?.product);
  // Изменить продукт
  const setPrd = useOutputStore((s) => s.setPrd);
  //   Включить/выкл склад
  const setStart = useOutputStore((s) => s.setStart);
  //   Изменить авторежим
  const setAutomode = useOutputStore((s) => s.setAutomode);
  //   Данные о складе
  const bCard = useInputStore((s) => s?.input?.bCard?.[idB]);
  const am = bCard?.am;
  const datestop = bCard?.datestop ? runTime(bCard?.datestop, 1) : '';

  // Данные для передачи на сервер
  const sPrd = useOutputStore((s) => s.prd);
  const sAm = useOutputStore((s) => s.automode);

  // Для быстрого изменения показа авторежима,
  // чтобы не ждать обновленные данные от сервера
  const [amode, setAmode] = useState(am);
  useEffect(() => {
    setAmode(am);
  }, [am]);
  
  const [aprd, setAprd] = useState(bCard?.product);

  return (
    <div className={style.container}>
      <h2 className={style.header}>Включить склад {bCard?.name}?</h2>
      <div className={style.subheader}>
        <span>Продукт: {bCard?.product?.name ?? 'Не выбран'}</span>
        <span>·</span>
        <span>Режим: {dictAm?.[am] ?? am}</span>
        <span>·</span>
        <span>
          {datestop ? `Склад включен: ${datestop}` : 'Склад выключен'}
        </span>
      </div>

      <span className={style.text}>Выберите продукт склада</span>
      <Select
        cls={style.product}
        value={aprd ?? 'Не выбран'}
        setValue={(p) => {
          // Зафиксировать продукт для передачи на сервер
          setPrd(p);
        }}
        list={listPrd}
        icon
        disabled={!isAuth}
      />

      <span className={style.text2}>Выберите режим для запуска склада</span>
      <div className={style.buttons_automode}>
        {dictAutomode.map((el) => (
          <Button
            key={el.code}
            label={el.name}
            active={el.code === amode}
            onClick={() => {
              // Зафиксировать авторежим для передачи на сервер
              setAutomode({ _id: idB, val: el.code }, false);
              setAmode(el.code);
            }}
            variant="grow"
            // disabled={!isAuth}
          />
        ))}
      </div>
      <div className={style.buttons}>
        <Button
          label="Отмена"
          active={false}
          onClick={() => {
            closeModal();
          }}
          variant="grow"
        />
        <Button
          label="Включить"
          active={true}
          onClick={() => {
            // Включить склад
            setStart({ _id: idB, val: true });
            // Установить продукт
            if (sPrd?._id)
              sProduct({ buildingId: idB, ...sPrd, prdName: sPrd.name });
            // Установить авторежим склада
            if (sAm?._id) sAutomode(sAm);

            closeModal(bCard?.start);
          }}
          variant="grow"
        />
      </div>
    </div>
  );
}

export default TurnOn;
