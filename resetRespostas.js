const { resetarRespostasCertificados, pool } = require('../database/db')

async function resetRespostas() {
  const total = await resetarRespostasCertificados()

  console.log(`Respostas apagadas: ${total}`)
}

resetRespostas()
  .catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })
