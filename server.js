const express = require('express')
const cors = require('cors')
const path = require('path')
const { initDb } = require('./database/db')
const app = express()

app.use(cors())
app.use(express.json())
app.use(express.static(path.join(__dirname, '..', 'front-end')))

const authRoutes = require('./routes/authRoutes')
const cursoRoutes = require('./routes/cursoRoutes')
const coordenadorRoutes = require('./routes/coordenadorRoutes')
const alunoRoutes = require('./routes/alunoRoutes')
const certificadoRoutes = require('./routes/certificadoRoutes')
const metricaRoutes = require('./routes/metricaRoutes')
const logRoutes = require('./routes/logRoutes')
const regraRoutes = require('./routes/regraRoutes')

app.use('/auth', authRoutes)
app.use('/cursos', cursoRoutes)
app.use('/coordenadores', coordenadorRoutes)
app.use('/alunos', alunoRoutes)
app.use('/certificados', certificadoRoutes)
app.use('/metricas', metricaRoutes)
app.use('/logs', logRoutes)
app.use('/regras', regraRoutes)
app.use('/uploads', express.static('uploads'))

app.use((err, req, res, next) => {
  const message = err.message || ''

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ mensagem: 'Arquivo muito grande. Maximo permitido: 5MB' })
  }

  if (message.includes('nao permitido') || message.includes('bloqueado')) {
    return res.status(400).json({ mensagem: message })
  }

  console.log(`[ERRO] ${message}`)
  return res.status(500).json({ mensagem: 'Erro interno no servidor' })
})

initDb()
  .then(() => {
    const port = process.env.PORT || 3000
    app.listen(port, () => {
      console.log(`Servidor rodando em http://localhost:${port}`)
    })
  })
  .catch(error => {
    console.error('[DB] Erro ao inicializar dados:', error.message)
    process.exit(1)
  })
