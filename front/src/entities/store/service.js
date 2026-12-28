import { create } from 'zustand';
import { get as getApi } from '@src/providers/api/service';
import { notification } from '@src/shared/ui/notification';

const useServiceStore = create((set) => ({
  info: null,
  ttyS: null,

  setInfo: (info) => set({ info }),
  setTtyS: (ttyS) => set({ ttyS }),

  /**
   * Загрузка информации о сети и COM-портах с PC (тот же origin, без IP).
   * @param {boolean} [silent] true — без уведомления об успехе
   * @returns {Promise}
   */
  fetchNetInfo: (silent = false) => {
    return getApi('net_info')
      .then((o) => {
        set({ info: o?.net ?? null, ttyS: o?.ttyS ?? null });
        if (!silent) notification.success('Информация о сети обновлена');
        return o;
      })
      .catch((e) => {
        notification.error(
          e.message || e.error || 'Ошибка получения информации о сети',
          { errorId: e.id },
        );
        set({ info: null, ttyS: null });
        throw e;
      });
  },
}));

export default useServiceStore;
