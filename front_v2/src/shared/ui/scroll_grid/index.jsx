import { Children, useRef, useState, useEffect } from 'react';
// import './style.css';
import Button from '../button/btn';
import style from './style.module.css';
import PageButton from '../button/paging_btn';

const dictSize = {
  bcard: { width: 372.75, height: 388 },
  scard_normal: { width: 377.67, height: 376.5 },
  scard_combi: { width: 377, height: 346 },
  // В складе холодильник не отображаются камеры, добавлено для совместимости
  scard_cold: { width: 377.67, height: 376.5 },
  sensor: { width: 292, height: 380 },
};
const GAP = 12;

const ScrollGrid = ({
  children,
  size = 'bcard',
  notPaging = false,
  onOk, // Кнопка Записать
}) => {
  const trackRef = useRef(null);
  const [cols, setCols] = useState(1);
  const [page, setPage] = useState(0);
  const items = Children.toArray(children);
  const perPage = cols * 2;
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const currentItems = items.slice(page * perPage, (page + 1) * perPage);

  const CARD_WIDTH = dictSize?.[size]?.width;
  const CARD_HEIGHT = dictSize?.[size]?.height;

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth;
      setCols(Math.max(1, Math.floor((w + GAP) / (CARD_WIDTH + GAP))));
    };

    measure();
    setPage(0);

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [items.length]);

  useEffect(() => {
    setPage(0);
  }, [items.length]);

  useEffect(() => {
    if (page >= totalPages) setPage(Math.max(0, totalPages - 1));
  }, [page, totalPages]);

  return (
    <div className={`${style.container} ${style[size]}`}>
      <div className={style.track} ref={trackRef}>
        {/* TODO */}
        <div
          className={`${style.grid} ${style[size]}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, ${CARD_WIDTH}px)`,
            gridTemplateRows: `repeat(2, ${CARD_HEIGHT}px)`,
          }}
        >
          {currentItems}
        </div>
      </div>
      {!notPaging && (
        <div className={style.paging}>
          <span className={style.page}>
            Страница {page + 1} из {totalPages}
          </span>
          <div className={style.buttons}>
            <PageButton
              label="Назад"
              variant="back"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            />
            <PageButton
              label="Далее"
              variant="next"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
            />
            {onOk && (
              <Button
                label="Сохранить"
                variant="usual"
                active={true}
                disabled={false}
                onClick={onOk}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScrollGrid;
