const { listarRegrasPorCurso, criarRegra, atualizarRegra, buscarCurso } = require('../database/db')
const { registrarLog } = require('../utils/logger')

function mapRegra(row) {
  return {
    id: row.id,
    cursoId: row.curso_id,
    area: row.area,
    limiteHoras: row.limite_horas
  }
}

async function listar(req, res) {
  const { cursoId } = req.params

  const regras = await listarRegrasPorCurso(cursoId)
  return res.status(200).json(regras.map(mapRegra))
}

async function cadastrar(req, res) {
  const { cursoId, area, limiteHoras, perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode cadastrar regras' })
  }

  if (!cursoId || !area || !limiteHoras) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos' })
  }

  const curso = await buscarCurso(cursoId)
  if (!curso) {
    return res.status(404).json({ mensagem: 'Curso nao encontrado' })
  }

  const regra = mapRegra(await criarRegra({ cursoId: Number(cursoId), area, limiteHoras: Number(limiteHoras) }))
  registrarLog('CADASTRO_REGRA', perfil, `Regra: ${area} - ${limiteHoras}h - Curso ID: ${cursoId}`)

  return res.status(201).json({ mensagem: 'Regra cadastrada com sucesso', regra })
}

async function atualizar(req, res) {
  const { id } = req.params
  const { limiteHoras, perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode atualizar regras' })
  }

  const regraAtualizada = await atualizarRegra(id, { limiteHoras: Number(limiteHoras) })

  if (!regraAtualizada) {
    return res.status(404).json({ mensagem: 'Regra nao encontrada' })
  }

  const regra = mapRegra(regraAtualizada)
  registrarLog('ATUALIZAR_REGRA', perfil, `Regra ID: ${id} - Novo limite: ${limiteHoras}h`)

  return res.status(200).json({ mensagem: 'Regra atualizada com sucesso', regra })
}

module.exports = { listar, cadastrar, atualizar }
