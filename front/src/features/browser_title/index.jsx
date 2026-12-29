import { useEffect } from 'react';
import useEquipStore from '@src/entities/store/equipment';

export default function BrowserTitle({}) {
  const name = useEquipStore((s) => s?.list?.[0]?.company?.name);
  const code = useEquipStore((s) => s?.list?.[0]?.company?.code);
  useEffect(() => {
    document.title = code && name ? `${code} ${name}` : 'Ангар';
  }, [code, name]);

  return <></>;
}
