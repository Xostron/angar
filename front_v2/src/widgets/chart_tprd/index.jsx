import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import Echart from '@src/shared/ui/echart/echart';
import useInputStore from '@src/entities/store/input';
import style from './style.module.css';

// Гистограмма темп. продукта в секции
export default function ChartTprd({ stl = {} }) {
  const { buildingId: idB, sectionId: idS } = useParams();
  // Датчики температуры для отображения
  const innerSec = useInputStore((s) => s?.input?.innerSec);
  // Теперь данные выбираются синхронно в теле компонента на основе актуальных idB и idS
  const tprds = innerSec?.[idB]?.[idS]?.tprdChart;
  const tprd = innerSec?.[idB]?.[idS]?.tprd;
  console.log(11, tprds);
  // Вычисляем loading прямо во время рендера без useState и useEffect!
  const isLoading = !tprds || tprds.length === 0;

  // Расчет конфига для графика
  const option = useMemo(
    () => fnOption(tprd, tprds),
    [tprds?.length, tprd?.min, tprd?.max, tprd?.target, idS],
  );
  return (
    <div className={style.container2}>
      {option && tprds && tprds?.length > 0 && (
        <Echart
          option={option}
          loading={isLoading}
          style={{ height: '259px', ...stl }}
        />
      )}
    </div>
  );

  // ********************************************************
  //   Конфиг для отрисовки графика
  function fnOption(tprd, tprds) {
    if (!tprds || tprds?.length === 0) return;
    const xLabels = tprds.map((el, i) => `t${i + 1}`);
    // Трансформируем массив объектов из стора в отдельные массивы для каждого датчика
    const series = tprds.reduce(
      (acc, el, i) => {
        acc.data.push(el.value);
        return acc;
      },
      {
        type: 'bar',
        itemStyle: {
          color: (params) => {
            const idx = params?.dataIndex;
            switch (tprds?.[idx]?.state) {
              case 'on':
                return '#65A7EE';
              case 'off':
                return '#7b8a9d';
              case 'alarm':
                return '#E83757';
              default:
                return '#65A7EE';
            }
          },
        },
        barWidth: '50%',
        barMaxWidth: 100,
        barMinWidth: 70,
        // Столбцы отрисовываются на переднем плане
        z: 3,
        silent: true, // отключение hover
        data: [],
        label: {
          show: true,
          position: 'insideTop', // Отображать текст ВНУТРИ столбца
          formatter: '{c} °', // {c} автоматически подставит число из data (21)
          color: '#fff', // Белый цвет текста, чтобы его было хорошо видно на синем фоне
          fontSize: 20, // Размер шрифта
          fontWeight: 'bold', // Жирный текст
        },
      },
    );

    // ГОРИЗОНТАЛЬНЫЕ ЛИНИИ МИН И МАКС
    series.markLine = {
      // Горизонтальные линии отрисовываем на заднем плане
      z: 1,
      symbol: ['none', 'none'], // Убираем стрелочки на концах линий
      silent: true, // График не будет "дёргаться" при наведении мыши на линии
      data: [],
    };
    // Линия Мин
    if (typeof tprd?.min == 'number')
      series.markLine.data.push({
        yAxis: tprd?.min,
        name: 'Мин',
        lineStyle: {
          color: '#65A7EE', // Синий/голубой цвет
          type: 'dashed',
          width: 2,
        },
        label: { show: false },
      });
    // Линия макс
    if (typeof tprd?.max == 'number')
      series.markLine.data.push({
        yAxis: tprd?.max,
        name: 'Макс',
        lineStyle: {
          color: '#E83757', // Красный цвет
          type: 'dashed', // Пунктирная линия ('solid', 'dashed', 'dotted')
          width: 2, // Толщина в пикселях
        },
        label: { show: false },
      });
    //   Линия цель
    if (typeof tprd?.target == 'number')
      series.markLine.data.push({
        yAxis: tprd?.target, // Значение для задания
        lineStyle: {
          color: '#65A7EE', // Синий/голубой цвет
          type: 'solid',
          width: 2,
        },
        label: { show: false },
      });

    // Конфиг для отрисовки столбчатой гистограммы
    const opt = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'none' },
        valueFormatter: (value) => `${value} °C`,
      },
      legend: { show: false },
      grid: {
        top: '46px', // Отступ сверху (чтобы поместилось имя оси Y "°C")
        bottom: '12px', // Минимальный отступ снизу
        left: '12px', // Отступ слева
        right: '12px', // Отступ справа
        containLabel: true, // ВАЖНО: ECharts сам посчитает размеры осей внутри этих 500px
      },
      xAxis: {
        type: 'category',
        data: xLabels,
        axisLabel: {
          show: true, // ОБЯЗАТЕЛЬНО включаем показ меток
          color: '#7B8A9D',
          fontSize: 20,
          fontWeight: 'normal',
        },
        axisTick: { show: true }, // Показываем засечки возле имен
        boundaryGap: ['10%', '10%'],
      },
      yAxis: {
        type: 'value',
        axisLabel: { formatter: '{value} °' },
        // АВТОМАТИЧЕСКИЙ МАСШТАБ С ЗАПАСОМ СВЕРХУ И СНИЗУ
        max: function (value) {
          // value.max — это максимальное значение среди всех ваших 10 датчиков
          // Добавим фиксированный запас, например, 3 градусов сверху:
          return Math.ceil(+(tprd?.max ?? value?.max ?? 0).toFixed(0) + 1);
        },
        // Функция для нижней границы: чтобы график не начинался с 0°C (когда температуры около 20°C),
        // делаем небольшой запас снизу, чтобы бары были высокими и наглядными.
        // min: function (value) {
        //   // Вычитаем 5 градусов от минимального замера, но не опускаемся ниже 0 (если нужно)
        //   const calculatedMin = value.min - 2;
        //   return calculatedMin > 0 ? Math.floor(calculatedMin) : 0;
        // },
      },
      //   Датчики
      series: [series],
    };

    return opt;
  }
}
