import style from './style.module.css';
import iconIncident from '@src/shared/dict/icon_incident';

function IncidentItem({ data = {} }) {
  if (!data?.msg) return <></>;

  let cls = `${style.container}`;

  return (
    <div className={cls}>
      <div className={style.base}>
        <img
          className={style.image}
          src={iconIncident?.[data?.code] ?? iconIncident?.[data?.order]}
          alt={data?.code + '-' + data?.order}
        />
        <div className={style.msg}>
          {data?.title ?? ''} {data?.msg ?? ''}
        </div>
      </div>
      <span className={style.date}>{data?.date ?? ''}</span>
    </div>
  );
}

export default IncidentItem;
