import { useRoute } from './router.js'
import Home from './screens/Home.jsx'
import History from './screens/History.jsx'
import { MyDetails, ShowMyDetails } from './screens/MyDetails.jsx'
import { NotFound } from './screens/InfoScreens.jsx'
import NextDays from './screens/NextDays.jsx'
import Settings from './screens/Settings.jsx'
import StartAccident from './accident/StartAccident.jsx'
import AccidentFlow from './accident/AccidentFlow.jsx'
import { PracticeDone, PracticeStart } from './screens/Practice.jsx'

export default function App() {
  const path = useRoute()

  if (path === '/') return <Home />
  if (path === '/my-details') return <MyDetails />
  if (path === '/my-details/show') return <ShowMyDetails />
  if (path === '/history') return <History />
  if (path === '/next-days') return <NextDays />
  if (path === '/settings') return <Settings />
  if (path === '/accident/start') return <StartAccident />
  if (path === '/practice') return <PracticeStart />
  if (path === '/practice/done') return <PracticeDone />

  const accident = path.match(/^\/accident\/(\d+)\/(\d+)$/)
  if (accident) {
    const id = Number(accident[1])
    return <AccidentFlow key={id} accidentId={id} stepNumber={Number(accident[2])} />
  }

  return <NotFound />
}
