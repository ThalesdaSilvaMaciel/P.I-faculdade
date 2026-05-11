const { registrarLogDb } = require('../database/db')

async function registrarLog(acao, usuario, detalhes) {
  const data = new Date()

  try {
    await registrarLogDb({ acao, usuario, detalhes, data })
  } catch (error) {
    console.log(`[LOG] Falha ao salvar log: ${error.message}`)
  }

  console.log(`[LOG] ${data.toLocaleString('pt-BR')} - ${acao} - ${usuario}`)
}

module.exports = { registrarLog }
