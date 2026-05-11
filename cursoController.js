const {
  listarCursos,
  criarCurso,
  atualizarCurso,
  excluirCurso,
  buscarCurso,
  atualizarRegrasCurso
} = require('../database/db')
const { registrarLog } = require('../utils/logger')

function mapCurso(row) {
  return {
    id: row.id,
    nome: row.nome,
    categoria: row.categoria,
    instrutor: row.instrutor,
    status: row.status,
    regras: row.regras || []
  }
}

async function listar(req, res) {
  const cursos = await listarCursos()
  return res.status(200).json(cursos.map(mapCurso))
}

async function cadastrar(req, res) {
  const { nome, categoria, instrutor, status, perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode cadastrar cursos' })
  }

  if (!nome || !categoria || !instrutor || !status) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos do curso' })
  }

  const curso = mapCurso(await criarCurso({ nome, categoria, instrutor, status }))
  registrarLog('CADASTRO_CURSO', perfil, `Curso: ${nome}`)

  return res.status(201).json({ mensagem: 'Curso cadastrado com sucesso', curso })
}

async function atualizar(req, res) {
  const cursoId = parseInt(req.params.id)
  const { nome, categoria, instrutor, status, perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode editar cursos' })
  }

  if (!nome || !categoria || !instrutor || !status) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos do curso' })
  }

  const cursoAtualizado = await atualizarCurso(cursoId, { nome, categoria, instrutor, status })

  if (!cursoAtualizado) {
    return res.status(404).json({ mensagem: 'Curso nao encontrado' })
  }

  const curso = mapCurso(cursoAtualizado)
  registrarLog('EDITAR_CURSO', perfil, `Curso ID: ${cursoId}`)

  return res.status(200).json({ mensagem: 'Curso atualizado com sucesso', curso })
}

async function excluir(req, res) {
  const cursoId = parseInt(req.params.id)
  const { perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode excluir cursos' })
  }

  const cursoExcluido = await excluirCurso(cursoId)

  if (!cursoExcluido) {
    return res.status(404).json({ mensagem: 'Curso nao encontrado' })
  }

  const curso = mapCurso(cursoExcluido)
  registrarLog('EXCLUIR_CURSO', perfil, `Curso: ${curso.nome}`)

  return res.status(200).json({ mensagem: 'Curso excluido com sucesso', curso })
}

async function configurarRegras(req, res) {
  const cursoId = parseInt(req.params.id)
  const { perfil, regras } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode configurar regras' })
  }

  if (!Array.isArray(regras)) {
    return res.status(400).json({ mensagem: 'Regras devem ser uma lista' })
  }

  const cursoAtualizado = await atualizarRegrasCurso(cursoId, regras)

  if (!cursoAtualizado) {
    return res.status(404).json({ mensagem: 'Curso nao encontrado' })
  }

  const curso = mapCurso(cursoAtualizado)
  registrarLog('CONFIGURAR_REGRAS', perfil, `Curso ID: ${cursoId}`)

  return res.status(200).json({ mensagem: 'Regras configuradas com sucesso', curso })
}

async function listarRegras(req, res) {
  const cursoId = parseInt(req.params.id)
  const curso = await buscarCurso(cursoId)

  if (!curso) {
    return res.status(404).json({ mensagem: 'Curso nao encontrado' })
  }

  return res.status(200).json({ curso: curso.nome, regras: curso.regras || [] })
}

module.exports = { listar, cadastrar, atualizar, excluir, configurarRegras, listarRegras }
