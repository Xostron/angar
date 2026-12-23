import Config from './config'
import Network from './network'
import Soft from './soft'
import Pc from './pc'
import Ping from './ping'
import journal from './journal'
const def = {
	1: Network,
	2: Config,
	3: Soft,
	4: Pc,
	ping: Ping,
	journal
}

export default def
