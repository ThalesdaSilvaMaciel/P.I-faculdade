const {
  listarCoordenadores,
  criarCoordenador,
  atualizarCoordenador,
  excluirCoordenador
} = require('../database/db')
const { registrarLog } = require('../utils/logger')

function mapCoordenador(row) {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    cursosIds: row.cursos_ids || [],
    status: row.status
  }
}

async function listar(req, res) {
  const coordenadores = await listarCoordenadores()
  return res.status(200).json(coordenadores.map(mapCoordenador))
}

async function cadastrar(req, res) {
  const { nome, email, cursoId, cursosIds, status, perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode cadastrar coordenadores' })
  }

  if (!nome || !email || (!cursoId && !Array.isArray(cursosIds)) || !status) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos do coordenador' })
  }

  const ids = Array.isArray(cursosIds) ? cursosIds.map(Number) : [Number(cursoId)]
  const coordenador = mapCoordenador(await criarCoordenador({ nome, email, cursosIds: ids, status }))
  registrarLog('CADASTRO_COORDENADOR', perfil, `Coordenador: ${nome}`)

  return res.status(201).json({ mensagem: 'Coordenador cadastrado com sucesso', coordenador })
}

async function atualizar(req, res) {
  const coordenadorId = parseInt(req.params.id)
  const { nome, email, cursoId, cursosIds, status, perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode editar coordenadores' })
  }

  if (!nome || !email || (!cursoId && !Array.isArray(cursosIds)) || !status) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos do coordenador' })
  }

  const ids = Array.isArray(cursosIds) ? cursosIds.map(Number) : [Number(cursoId)]
  const coordenadorAtualizado = await atualizarCoordenador(coordenadorId, { nome, email, cursosIds: ids, status })

  if (!coordenadorAtualizado) {
    return res.status(404).json({ mensagem: 'Coordenador nao encontrado' })
  }

  const coordenador = mapCoordenador(coordenadorAtualizado)
  registrarLog('EDITAR_COORDENADOR', perfil, `Coordenador ID: ${coordenadorId}`)

  return res.status(200).json({ mensagem: 'Coordenador atualizado com sucesso', coordenador })
}

async function excluir(req, res) {
  const coordenadorId = parseInt(req.params.id)
  const { perfil } = req.body

  if (perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Apenas o Super Admin pode excluir coordenadores' })
  }

  const coordenadorExcluido = await excluirCoordenador(coordenadorId)

  if (!coordenadorExcluido) {
    return res.status(404).json({ mensagem: 'Coordenador nao encontrado' })
  }

  const coordenador = mapCoordenador(coordenadorExcluido)
  registrarLog('EXCLUIR_COORDENADOR', perfil, `Coordenador: ${coordenador.nome}`)

  return res.status(200).json({ mensagem: 'Coordenador excluido com sucesso', coordenador })
}

module.exports = { listar, cadastrar, atualizar, excluir }
