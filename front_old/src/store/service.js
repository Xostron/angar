import { create } from 'zustand';
import { get as getApi } from '@tool/api/service';
import { notification } from '@cmp/notification';

const useServiceStore = create((set, get) => ({
	info: null,
	ttyS: null,

	setInfo: (info) => set({ info }),
	setTtyS: (ttyS) => set({ ttyS }),

	/**
	 * Загрузка информации о сети и COM-портах.
	 * @returns {Promise}
	 */
	fetchNetInfo: () => {
		return getApi('net_info')
			.then((o) => {
				set({ info: o.net, ttyS: o.ttyS });
				notification.success('Информация о сети обновлена');
			})
			.catch((e) => {
				notification.error(
					e.message || e.error || 'Ошибка получения информации о сети',
					{ errorId: e.id }
				);
				set({ info: null });
				throw e;
			});
	},
}));

export default useServiceStore;
