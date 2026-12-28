import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import Header from '@src/cmp/header'
import def from './def'
import './style.css'
import Nav from './nav'
import useServiceStore from '@store/service'

function Service({ header = false }) {
	const { type } = useParams()
	const fetchNetInfo = useServiceStore((s) => s.fetchNetInfo)
	const Content = def[type]

	useEffect(() => {
		fetchNetInfo()
	}, [])

	return (
		<>
			{header && <Header />}
			<main className='page-service-main'>
				<section className='page-service'>
					{Content ? (
						<Content />
					) : (
						<div style={{ padding: '20px', textAlign: 'center' }}>
							<span style={{ fontSize: '18px', color: '#888' }}>
								Раздел не найден
							</span>
						</div>
					)}
				</section>
				<Nav />
			</main>
		</>
	)
}

export default Service
