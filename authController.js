const bcrypt = require('bcrypt')
const { buscarUsuarioPorEmail } = require('../database/db')
const { registrarLog } = require('../utils/logger')

async function login(req, res) {
  const { email, senha } = req.body

  if (!email || !senha) {
    return res.status(400).json({ mensagem: 'Preencha todos os campos' })
  }

  const usuario = await buscarUsuarioPorEmail(email)

  if (!usuario) {
    return res.status(401).json({ mensagem: 'Usuário não encontrado' })
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha)

  if (!senhaValida) {
    return res.status(401).json({ mensagem: 'Senha incorreta' })
  }

  registrarLog('LOGIN', usuario.email, `Perfil: ${usuario.perfil}`)

  return res.status(200).json({
    mensagem: 'Login realizado com sucesso',
    usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil }
  })
}

module.exports = { login }
