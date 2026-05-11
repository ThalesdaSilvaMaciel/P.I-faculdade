const { listarAlunos, criarAluno, atualizarAluno, excluirAluno } = require('../database/db')
const { registrarLog } = require('../utils/logger')

function mapAluno(row) {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    cursoId: row.curso_id,
    status: row.status
  }
}

async function listar(req, res) {
  const alunos = await listarAlunos()
  return res.status(200).json(alunos.map(mapAluno))
}

async function cadastrar(req, res) {
  const { nome, email, cursoId, status, perfil } = req.body

  if (perfil !== 'coordenador' && perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Sem permissão para cadastrar alunos' })
  }

  if (!nome || !email || !cursoId) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos' })
  }

  const aluno = mapAluno(await criarAluno({ nome, email, cursoId: Number(cursoId), status: status || 'ativo' }))
  registrarLog('CADASTRO_ALUNO', perfil, `Aluno: ${nome}`)

  return res.status(201).json({ mensagem: 'Aluno cadastrado com sucesso', aluno })
}

async function editar(req, res) {
  const { nome, email, cursoId, status, perfil } = req.body
  const id = parseInt(req.params.id)

  if (perfil !== 'coordenador' && perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Sem permissao para editar alunos' })
  }

  if (!nome || !email || !cursoId || !status) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos' })
  }

  const alunoAtualizado = await atualizarAluno(id, { nome, email, cursoId: Number(cursoId), status })

  if (!alunoAtualizado) {
    return res.status(404).json({ mensagem: 'Aluno nao encontrado' })
  }

  const aluno = mapAluno(alunoAtualizado)
  registrarLog('EDITAR_ALUNO', perfil, `Aluno: ${nome}`)

  return res.status(200).json({ mensagem: 'Aluno atualizado com sucesso', aluno })
}

async function excluir(req, res) {
  const { perfil } = req.body
  const id = parseInt(req.params.id)

  if (perfil !== 'coordenador' && perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Sem permissao para excluir alunos' })
  }

  const alunoExcluido = await excluirAluno(id)

  if (!alunoExcluido) {
    return res.status(404).json({ mensagem: 'Aluno nao encontrado' })
  }

  const aluno = mapAluno(alunoExcluido)
  registrarLog('EXCLUIR_ALUNO', perfil, `Aluno: ${aluno.nome}`)

  return res.status(200).json({ mensagem: 'Aluno excluido com sucesso', aluno })
}

module.exports = { listar, cadastrar, editar, excluir }
