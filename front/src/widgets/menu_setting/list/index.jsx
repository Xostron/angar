import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import useEquipStore from '@store/equipment';
import Item from './item';
import style from '../style.module.css';
import data from '@src/page/settings/def'

//Отображение списка  настроек
export default function List({ clsList, clsItem }) {
  const { buildingId } = useParams();
  const getMenuFactory = useEquipStore((s) => s?.getMenuFactory);
  const apiInfo = useEquipStore((s) => s.apiInfo);

  const menuFactory = useMemo(() => {
    return getMenuFactory(buildingId, data);
  }, [apiInfo]);

  return (
    <section className={clsList ? clsList : style.list_menu}>
      {menuFactory?.map((el, i) => (
        <Item data={el} index={i} key={i} cls={clsItem ? clsItem : ''} />
      ))}
    </section>
  );
}
