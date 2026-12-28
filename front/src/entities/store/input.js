import { create } from 'zustand';

// Данные от сервера: датчики, режимы, настройки
const useInputStore = create((set, get) => ({
  input: {
    // [sensorId]:...
    // [valveId]:...
    // [fanId]:...
    // [factory]:...
    // [output]:...
    // [retain]:...
  },
  alarm: {},
  // Инициализация входов
  initIn: (r) => {
    return set({ input: r });
  },
  // Аварийные сообщения
  initAlr: (r) => {
    return set({ alarm: r });
  },
  // Получить значение сигнала (концевик, обр связь вентилятора)
  getSignal(id) {
    const signal = get()?.input?.[id];
    return signal;
  },
  getHideValueSetting(idB, typeStg, markCode) {
    const coef = get()?.input?.coef?.[idB]?.[typeStg]?.[markCode];
    return coef;
  },
  getValueSetting(code, build, type, prd, factory) {
    const stgV = get()?.input?.retain?.[build]?.setting?.[type];
    if (!code) return null;
    if (
      [
        'antibliz',
        'heating',
        'overVlv',
        'accel',
        'idle',
        'idleCold',
        'co2',
        'ozon',
        'heater',
        'smoking',
        'demo',
        'heattcnl',
      ].includes(type)
    ) {
      // if (code[0]=='cooler') console.log(22, code, stgV?.[code[0]]?.[code[1]])
      // Без продукта
      if (code?.length === 1) {
        return stgV?.[code[0]] ?? factory;
      }
      if (code?.length === 2) {
        return stgV?.[code[0]]?.[code[1]] ?? factory;
      }
    } else {
      // С продуктом
      if (code?.length === 1) {
        return stgV?.[prd]?.[code[0]] ?? factory;
      }
      if (code?.length === 2) {
        return stgV?.[prd]?.[code[0]]?.[code[1]] ?? factory;
      }
    }
  },
  // Получить готовое значение с датчика (с коррекцией)
  getValue(sensorId) {
    const input = get().input;
    return input?.[sensorId]?.value ?? null;
  },
  getSens(sensorId) {
    const input = get().input;
    return input?.[sensorId];
  },
  getRaw(sensorId) {
    const input = get().input;
    return input?.[sensorId]?.raw;
  },
  // Получить мин, макс
  getMinMax(arrSens, info = []) {
    const n = [
      { ...info[0], value: null },
      { ...info[1], value: null },
    ];
    if (!arrSens) return n;
    const result = [];
    for (const o of arrSens) {
      const value = get().getValue(o?._id);
      if (value == null) continue;
      result.push(value);
    }
    if (result.length === 1) {
      return [
        { ...info[0], value: result?.[0] },
        { ...info[1], value: result?.[0] },
      ];
    }
    // сортировка по возрастанию
    result.sort((a, b) => a - b);
    return [
      { ...info[0], value: result?.[0] },
      { ...info[1], value: result?.[result.length - 1] },
    ];
  },
  // Получить раму датчика и его значение min или max
  getValueGr(arrSens, type, max = false) {
    if (!arrSens) return { value: null, type };
    const input = get().input;
    const r = arrSens
      ?.map((el) => ({ ...el, ...input?.[el?._id] }))
      ?.filter((el) => el?.on === true)
      ?.sort((a, b) => a.value - b.value);
    if (max) return r[r.length - 1];
    return r[0];
  },
  getTotalBy(key, type, id) {
    const o = get()?.input?.total?.[id]?.[key];
    return { state: o?.state, value: o?.[type] };
  },
  getTotal(key, type) {
    const o = get()?.input?.total?.[key];
    return { state: o?.state, value: o?.[type] };
  },
  getFan(fan) {
    const r = get()?.input?.[fan?._id] ?? {};
    return { ...fan, ...r };
  },
  factory: () => get()?.input?.factory?.setting,
  // Процент открытия клапана
  posV(vlvId, buildId) {
    const retain = get().input.retain;
    // время открытия клапана (калибровка)
    const f = retain?.[buildId]?.valve?.[vlvId] ?? 1;
    // Текущая позиция клапана, мс
    const t = retain?.[buildId]?.valvePosition?.[vlvId] ?? 0;
    // Текущая позиция (%)
    return ((t * 100) / f)?.toFixed(0);
  },
  // Cостояние клапана
  stateV(vlvId) {
    if (!vlvId) return null;
    const input = get().input;
    const output = get().input.outputEq;
    const opn = input?.[vlvId]?.open;
    const cls = input?.[vlvId]?.close;
    const iopn = output?.[vlvId]?.open;
    const icls = output?.[vlvId]?.close;
    if ((opn && cls) || (iopn && icls)) return 'alr';
    if (!opn && !cls && !iopn && !icls) return 'popn';
    if (iopn) return 'iopn';
    if (icls) return 'icls';
    if (opn) return 'opn';
    if (cls) return 'cls';
  },
  automode(buildingId) {
    return get().input?.retain?.[buildingId]?.automode;
  },
  // Вернуть массив аварий-баннеров для склада
  bannerB(idB, code) {
    if (!idB) return [];
    const arr = [];
    const local = Object.values(
      get()?.alarm?.banner?.local?.[idB] ?? {},
    ).filter((el) => el);
    const connect = get()?.alarm?.banner?.connect?.[idB];
    const notTune = get()?.alarm?.banner?.notTune?.[idB];
    const battery = get()?.alarm?.banner?.battery?.[idB];
    const supply = Object.values(
      get()?.alarm?.banner?.supply?.[idB] ?? {},
    ).filter((el) => el);
    const bldOff = get()?.alarm?.banner?.bldOff?.[idB];

    local.length ? arr.push(local[0]) : null;
    connect ? arr.push(connect) : null;
    notTune ? arr.push(notTune) : null;
    battery ? arr.push(battery) : null;
    supply.length ? arr.push(supply[0]) : null;
    bldOff ? arr.push(bldOff) : null;
    return arr;
  },
  // Вернуть массив аварий-баннеров для секции
  bannerS(idB, idS) {
    if (!idB || !idS) return [];
    const arr = [];
    const local =
      get()?.alarm?.banner?.local?.[idB]?.[idS] ??
      get()?.alarm?.banner?.local?.[idB]?.[idB];
    const connect = get()?.alarm?.banner?.connect?.[idB];
    const notTune = get()?.alarm?.banner?.notTune?.[idB];
    const battery = get()?.alarm?.banner?.battery?.[idB];
    const supply =
      get()?.alarm?.banner?.supply?.[idB]?.[idS] ??
      get()?.alarm?.banner?.supply?.[idB]?.[idB];
    const bldOff = get()?.alarm?.banner?.bldOff?.[idB];

    local ? arr.push(local) : null;
    connect ? arr.push(connect) : null;
    notTune ? arr.push(notTune) : null;
    battery ? arr.push(battery) : null;
    supply ? arr.push(supply) : null;
    bldOff ? arr.push(bldOff) : null;
    return arr;
  },
}));

export default useInputStore;
