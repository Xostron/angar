import {
  Children,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
} from 'react';
import PageButton from '@src/shared/ui/button/paging_btn';
import Button from '@src/shared/ui/button/btn';
import style from './style.module.css';
import useModalStore from '@src/entities/store/modal';
import useAuthStore from '@src/entities/store/auth';

// Высота области для карточек настроек
const height = 735;

export default function SettingContainer({
  children,
  stl,
  sendSettingAu,
  sendTune,
  typeStg,
}) {
  const isAuth = useAuthStore((s) => s.isAuth);
  const openModal = useModalStore((s) => s.open);
  const [page, setPage] = useState(0);

  // Массив координат каждого элемента: [{ top: 0, height: 120 }, ...]
  const [metrics, setMetrics] = useState([]);
  const measureRef = useRef(null);
  const items = Children.toArray(children);

  //   При переключении между типами настроек - сброс страницы
  useEffect(() => {
    setPage(0);
  }, [typeStg]);

  // Измеряем реальные top и height каждого элемента в flex-wrap потоке
  useLayoutEffect(() => {
    const container = measureRef.current;
    if (!container) return;

    const updateMetrics = () => {
      const childNodes = Array.from(container.children);
      const next = childNodes.map((el) => ({
        top: el.offsetTop,
        height: el.offsetHeight,
      }));

      setMetrics((prev) =>
        prev.length === next.length &&
        prev.every(
          (v, i) => v.top === next[i].top && v.height === next[i].height,
        )
          ? prev
          : next,
      );
    };

    updateMetrics();

    const observer = new ResizeObserver(updateMetrics);
    observer.observe(container);
    Array.from(container.children).forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [children, typeStg]);

  // Группируем элементы в страницы по их реальному положению в потоке
  const pages = useMemo(() => {
    if (!items.length) return [[]];
    if (metrics.length !== items.length) return [items];

    const result = [];
    let currentPage = [];
    let pageStartTop = metrics[0].top;

    items.forEach((item, index) => {
      const { top, height: itemHeight } = metrics[index];
      const isHide = item.props?.el?.typecard == 'hide';
      const usedHeight = top - pageStartTop;

      const isOver60Percent =
        isHide && currentPage.length > 0 && usedHeight / height > 0.6;
      const isFitsHeight =
        usedHeight + itemHeight <= height || currentPage.length === 0;

      if (!isOver60Percent && isFitsHeight) {
        currentPage.push(item);
      } else {
        result.push(currentPage);
        currentPage = [item];
        pageStartTop = top;
      }

      if (isHide && currentPage.length === 1) {
        const minReserved = height * 0.45;
        if (itemHeight < minReserved) {
          pageStartTop -= minReserved - itemHeight;
        }
      }
    });

    if (currentPage.length > 0) {
      result.push(currentPage);
    }

    return result;
  }, [items, metrics]);

  const totalPage = pages.length;
  const safePage = Math.min(page, totalPage - 1);
  const currentItems = pages[safePage] ?? [];

  //   Кнопка записать - подтверждение записи
  function open() {
    const fnYes = typeStg == 'tuneup' ? sendTune : sendSettingAu;
    openModal('ConfirmAction', { fnYes });
  }

  return (
    <section className={style.container} style={stl}>
      {/* Измерительный слой (невидимый): те же классы и ширина */}
      <div className={style.measureClip} aria-hidden="true">
        <div
          ref={measureRef}
          className={`${style.children} ${style.measureLayer}`}
          aria-hidden="true"
        >
          {items}
        </div>
      </div>

      {/* Видимый блок настроек */}
      <div
        className={style.children}
        style={{ '--children-height': `${height}px` }}
      >
        {currentItems}
      </div>

      {/* Кнопки управления и Сохранения */}
      <div className={style.paging}>
        <span>
          Страница {safePage + 1} из {totalPage}
        </span>
        <div className={style.buttons}>
          <PageButton
            label="Назад"
            variant="back"
            disabled={safePage === 0}
            onClick={() => setPage((p) => p - 1)}
          />
          <PageButton
            label="Далее"
            variant="next"
            disabled={safePage >= totalPage - 1}
            onClick={() => setPage((p) => p + 1)}
          />
          <Button label="Записать" disabled={!isAuth} onClick={open} />
        </div>
      </div>
    </section>
  );
}
