import { api } from '@/svc/http'
import { today } from '@/svc/weather'

// food ideas for the city, by the hour and the weather
export const GET = api(({ db, body }) => today(db, String((body as { city?: string }).city ?? '').slice(0, 40)), {
  open: true,
})
