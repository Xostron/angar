import { Children, useRef, useState, useEffect } from 'react';
import PageButton from '@src/shared/ui/button/paging_btn';
import Button from '@src/shared/ui/button/btn';
import style from './style.module.css';
import useModalStore from '@src/entities/store/modal';

const dictSize = {
  usual: {
    width: 702,
    height: 110,
    rowGap: 12,
    gap: 20,
  },
  more: {
    width: 702,
    height: 110,
    rowGap: 12,
    gap: 20,
  },
  hide: {
    width: 1428,
    height: 144,
    rowGap: 12,
  },
  group: {
    width: 702,
    height: null, // 110px * N (кол-во настроек в группе)
    rowGap: 12,
    gap: 20,
  },
};

export default function SettingContainer({
  children,
  stl,
  sendSettingAu,
  typeStg,
}) {
  const openModal = useModalStore((s) => s.open);
  const height = 835;
  //   Текущая страница
  const [page, setPage] = useState(0);
  //   Сброс на 1 страницу при изменении типа настройки
  useEffect(() => {
    setPage(0);
  }, [typeStg]);
  //   Все элементы
  const items = Children.toArray(children);
  //   Кол-во элементов на странице по-умолчанию
  const perPage = 10;
//   console.log(123, children);
  //   Кол-во страниц
  const totalPage = Math.max(1, Math.ceil(items.length / perPage));
  //   Элементы на текущей странице
  const currentItems = items.slice(page * perPage, (page + 1) * perPage);
  return (
    <section className={style.container} style={stl}>
      {/* Настройки */}
      <div className={style.children}>{currentItems}</div>
      {/* Кнопки управления и Сохранения */}
      <div className={style.paging}>
        <span>
          Страница {page + 1} из {totalPage}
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
            disabled={page >= totalPage - 1}
            onClick={() => setPage((p) => p + 1)}
          />
          <Button label="Записать" disabled={false} onClick={open} />
        </div>
      </div>
    </section>
  );
  function open() {
    openModal('ConfirmAction', { fnYes: sendSettingAu });
  }
}
