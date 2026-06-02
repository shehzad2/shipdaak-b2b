import express from 'express'
import cors from 'cors'
import routes from './routes'
import "./jobs/worker"
const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.send('Shipdaak API Running')
})

app.use('/api', routes)

export default app