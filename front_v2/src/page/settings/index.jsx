import { useNavigate, useParams } from 'react-router-dom';
import { useMemo } from 'react';
import { rack } from './fn';
import useOutputStore from '@src/entities/store/output';
import useInputStore from '@src/entities/store/input';
import useEquipStore from '@src/entities/store/equipment';
import useAuthStore from '@src/entities/store/auth';
import style from './style.module.css';
import Menu from '@src/widgets/menu_setting';
import SettingContainer from './container';
import CardSetting from './card_setting';

export default function SettingsPage() {
  const { buildingId: idB, type } = useParams();
  const isAuth = useAuthStore((s) => s.isAuth);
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
  //   const hideCoef = useInputStore((s) => s.input?.coef?.[idB]);
  const getHideValueSetting = useInputStore((s) => s.getHideValueSetting);
  //   console.log(11, hideCoef);
  // skip - настройки которые необходимо скрыть|показать
  const getSkip = useOutputStore((s) => s?.getSkip);
  // Заводские настройки - Рама
  const getFactory = useEquipStore((s) => s?.getFactory);

  // ***************** Значения склада *****************
  const inputStore = useInputStore((s) => s?.input);
  //   Продукт склада
  const prd = inputStore?.retain?.[idB]?.product?.code;

  // Рама склада
  const bld = useMemo(() => getBld(idB), [getBld, idB]);
  //   hide - Настройки скрыть|показать
  const skip = useMemo(
    () => getSkip?.(idB, type, inputStore),
    [getSkip, idB, type, inputStore],
  );
  //   Заводские значения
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
    typeStg: type,
    bldType,
    prd,
    fct,
    retainTune,
    tune,
    equipSect,
  };

  //   Статичные данные для отображения настроек
  // (иконка, текст, заводское значение, ед измерения, тип поля)
  // Пользовательских значений тут нет, они вписываются по факту
  // при рендере компонента
  //  console.log(11, )
  const data = rack(
    o,
    getHideValueSetting,
    getValueSetting,
    delRowSettingAu,
    setSettingAu,
    sendSettingAu,
    sendTune,
    onSwitch,
  );

  // ***************** Стили *****************
  // const sumStg = kindList.length + def.length
  // const { st, stl, sth, stn } = sty(data, sumStg)
  return (
    <main className={style.main}>
      <SettingContainer sendSettingAu={sendSettingAu} typeStg={type}>
        {data.list.map((el, i) => (
          <CardSetting key={i} el={el} typeStg={type} isAuth={isAuth} />
        ))}
      </SettingContainer>

      <Menu type="nav" />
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
