import { useRoute } from './router.js'
import Home from './screens/Home.jsx'
import { History, MyDetails, NextDays, NotFound } from './screens/InfoScreens.jsx'
import AccidentFlow from './accident/AccidentFlow.jsx'

export default function App() {
  const path = useRoute()

  if (path === '/') return <Home />
  if (path === '/my-details') return <MyDetails />
  if (path === '/history') return <History />
  if (path === '/next-days') return <NextDays />

  const accident = path.match(/^\/accident\/(\d+)$/)
  if (accident) return <AccidentFlow stepNumber={Number(accident[1])} />

  return <NotFound />
}
