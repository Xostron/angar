import { useNavigate, useParams } from 'react-router-dom';
import useOutputStore from '@src/entities/store/output';
import useInputStore from '@src/entities/store/input';
import useEquipStore from '@src/entities/store/equipment';
import { useShallow } from 'zustand/react/shallow';
import style from './style.module.css';
import Menu from './menu';
import def from './def';
import { rack } from './fn';
import { useMemo } from 'react';
import Button from '@src/shared/ui/button/btn';

export default function SettingsPage() {
  const { buildingId: idB, type } = useParams();
  // ***************** Функции *****************
  const getBld = useEquipStore((s) => s.getBld);
  //  Калибровка клапанов
  const setTune = useOutputStore((s) => s.setTune);
  const tune = useOutputStore((s) => s.tune);
  const sendTune = useOutputStore((s) => s.sendTune);
  // Изменение, запись настроек, было ли изменение(для подсветки измененных значений)
  const setSettingAu = useOutputStore((s) => s.setSettingAu);
  const delRowSettingAu = useOutputStore((s) => s.delRowSettingAu);
  const sendSettingAu = useOutputStore((s) => s.sendSettingAu);
  const hasChanged = useOutputStore((s) => s.hasChangedSettingAu);
  const getValueSetting = useInputStore((s) => s?.getValueSetting);
  // skip - настройки которые необходимо скрыть|показать
  const getSkip = useOutputStore((s) => s?.getSkip);
  // Заводские настройки - Рама
  const getFactory = useEquipStore((s) => s?.getFactory);

  // ***************** Значения склада *****************
  const inputStore = useInputStore((s) => s?.input);
  //   Продукт склада
  const prd = inputStore?.retain?.[idB]?.product?.code;

  // 2. Вычисляем значения через useMemo
  const bld = useMemo(() => getBld(idB), [getBld, idB]);
  const skip = useMemo(
    () => getSkip?.(idB, type, inputStore),
    [getSkip, idB, type, inputStore],
  );

  const fct = useMemo(
    () => getFactory(skip, type, prd),
    [getFactory, skip, type, prd],
  );

  // Меню настроек
  const kindList = bld?.kindList;
  const bldType = bld?.type;
  const equipSect = bld?.section;

  //   Пользовательские значения калибровки
  const retainTune = inputStore?.retain?.[idB]?.valve;

  // ***************** Экран - Меню *****************
  if (type === 'general') return <Menu />;

  // ***************** Экраны - Настроек *****************
  const o = {
    idB,
    bldType,
    type,
    prd,
    equipSect,
    fct,
    retainTune,
    tune,
  };

  const data = rack(
    o,
    {
      getValueSetting,
      build: idB,
      type,
      prd,
    },
    delRowSettingAu,
    setSettingAu,
    sendSettingAu,
    sendTune,
    onSwitch,
  );
  //   console.log(11, data);

  // ***************** Стили *****************
  // const sumStg = kindList.length + def.length
  // const { st, stl, sth, stn } = sty(data, sumStg)
  return (
    <main className={style.main}>
      <section className={style.content}>
        <div className={style.setting}></div>
        <div className={style.buttons}>
          <Button
            label="Записать"
            disabled={false}
            onClick={() => {
              console.log(123);
            }}
          />
        </div>
      </section>

      <Menu
        clsItem={style.item_navmenu}
        clsList={style.list_navmenu}
        type="nav"
      />
    </main>
  );

  // Вкл/выкл калибровку клапанов - Обработчик Switch
  function onSwitch(vlv, val) {
    if (!val) {
      setTune({ ...vlv, _stage: null });
      return;
    }
    setTune({ ...vlv, _stage: 'begin', _build: build });
  }
}
