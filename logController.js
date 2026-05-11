const { listarLogs } = require('../database/db')

async function listar(req, res) {
  const { perfil } = req.query

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode ver os logs' })
  }

  const logs = await listarLogs()
  return res.status(200).json(logs.map(log => ({
    ...log,
    data: log.data ? new Date(log.data).toLocaleString('pt-BR') : ''
  })))
}

module.exports = { listar }
