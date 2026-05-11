const {
  listarCertificados,
  criarCertificado,
  listarCertificadosPorAluno,
  buscarCertificado,
  atualizarCertificado,
  buscarAluno,
  buscarCoordenadorPorCurso
} = require('../database/db')
const { registrarLog } = require('../utils/logger')
const { enviarEmailNovaSolicitacao, enviarEmailAprovado, enviarEmailReprovado } = require('../utils/mailer')

function mapCertificado(row) {
  return {
    id: Number(row.id),
    alunoId: row.aluno_id,
    cursoId: row.curso_id,
    horas: row.horas,
    arquivo: row.arquivo,
    status: row.status,
    motivo: row.motivo,
    dataEnvio: row.data_envio,
    dataResposta: row.data_resposta
  }
}

function inferirDataEnvio(certificado) {
  if (certificado.dataEnvio || certificado.data_envio) return certificado.dataEnvio || certificado.data_envio

  const timestamp = String(certificado.arquivo || '').match(/^(\d{13})-/)
  if (timestamp) {
    return new Date(Number(timestamp[1])).toISOString()
  }

  return new Date().toISOString()
}

async function listar(req, res) {
  const { perfil } = req.query

  if (perfil !== 'coordenador' && perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Sem permissao para ver certificados' })
  }

  const certificados = await listarCertificados()
  return res.status(200).json(certificados.map(mapCertificado))
}

async function upload(req, res) {
  const { alunoId, cursoId, horas } = req.body

  if (!req.file) {
    return res.status(400).json({ mensagem: 'Nenhum arquivo enviado' })
  }

  if (!alunoId || !cursoId || !horas) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos' })
  }

  const certificado = mapCertificado(await criarCertificado({
    id: Date.now(),
    alunoId: Number(alunoId),
    cursoId: Number(cursoId),
    horas: parseInt(horas),
    arquivo: req.file.filename,
    dataEnvio: new Date()
  }))
  registrarLog('UPLOAD_CERTIFICADO', `Aluno ID: ${alunoId}`, `Arquivo: ${req.file.filename} - ${horas}h`)

  const aluno = await buscarAluno(Number(alunoId))
  const coordenador = await buscarCoordenadorPorCurso(Number(cursoId))

  if (aluno && coordenador) {
    await enviarEmailNovaSolicitacao(coordenador.email, aluno.nome)
  }

  return res.status(201).json({ mensagem: 'Certificado enviado com sucesso', certificado })
}

async function buscarHoras(req, res) {
  const alunoId = req.params.alunoId
  const certificados = (await listarCertificadosPorAluno(Number(alunoId))).map(mapCertificado)
  const totalHoras = certificados.reduce((total, certificado) => total + (certificado.horas || 0), 0)

  return res.status(200).json({ totalHoras, certificados })
}

async function aprovar(req, res) {
  const { perfil, cursoId, horas } = req.body
  const id = parseInt(req.params.id)

  if (perfil !== 'coordenador' && perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Sem permissao para aprovar certificados' })
  }

  const atual = await buscarCertificado(id)

  if (!atual) {
    return res.status(404).json({ mensagem: 'Certificado nao encontrado' })
  }

  const certificado = mapCertificado(await atualizarCertificado(id, {
    cursoId: cursoId ? Number(cursoId) : null,
    horas: horas ? parseInt(horas) : null,
    status: 'aprovado',
    motivo: null,
    dataEnvio: inferirDataEnvio(atual)
  }))
  registrarLog('APROVAR_CERTIFICADO', perfil, `Certificado ID: ${id}`)

  const aluno = await buscarAluno(certificado.alunoId)
  if (aluno) {
    await enviarEmailAprovado(aluno.email, aluno.nome)
  }

  return res.status(200).json({ mensagem: 'Certificado aprovado com sucesso', certificado })
}

async function reprovar(req, res) {
  const { perfil, motivo, cursoId, horas } = req.body
  const id = parseInt(req.params.id)

  if (perfil !== 'coordenador' && perfil !== 'superadmin') {
    return res.status(403).json({ mensagem: 'Sem permissao para reprovar certificados' })
  }

  const atual = await buscarCertificado(id)

  if (!atual) {
    return res.status(404).json({ mensagem: 'Certificado nao encontrado' })
  }

  const motivoFinal = motivo || 'Sem motivo informado'
  const certificado = mapCertificado(await atualizarCertificado(id, {
    cursoId: cursoId ? Number(cursoId) : null,
    horas: horas ? parseInt(horas) : null,
    status: 'reprovado',
    motivo: motivoFinal,
    dataEnvio: inferirDataEnvio(atual)
  }))
  registrarLog('REPROVAR_CERTIFICADO', perfil, `Certificado ID: ${id} - Motivo: ${certificado.motivo}`)

  const aluno = await buscarAluno(certificado.alunoId)
  if (aluno) {
    await enviarEmailReprovado(aluno.email, aluno.nome, certificado.motivo)
  }

  return res.status(200).json({ mensagem: 'Certificado reprovado', certificado })
}

module.exports = { listar, upload, buscarHoras, aprovar, reprovar }
