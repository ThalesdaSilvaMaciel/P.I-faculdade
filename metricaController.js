const { buscarMetricas } = require('../database/db')

async function buscar(req, res) {
  const { perfil } = req.query

  if (perfil !== 'superadmin' && perfil !== 'coordenador') {
    return res.status(403).json({ mensagem: 'Sem permissao para ver metricas' })
  }

  return res.status(200).json(await buscarMetricas())
}

module.exports = { buscar }
