const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransport({
  host: 'smtp.office365.com',
  port: 587,
  secure: false,
  auth: {
    user: 'seu-email@pe.senac.br',
    pass: 'sua-senha'
  }
})

// verifica se o e-mail tem formato válido
function emailValido(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return regex.test(email)
}

async function enviarEmailNovaSolicitacao(emailCoordenador, nomeAluno) {
  if (!emailValido(emailCoordenador)) {
    console.log(`[MAILER] Email inválido: ${emailCoordenador}`)
    return
  }

  try {
    await transporter.sendMail({
      from: 'seu-email@pe.senac.br',
      to: emailCoordenador,
      subject: 'Nova solicitação de atividade complementar',
      text: `O aluno ${nomeAluno} enviou um certificado para validação. Acesse o sistema para aprovar ou reprovar.`
    })
    console.log(`[MAILER] Email enviado para ${emailCoordenador}`)
  } catch (erro) {
    console.log(`[MAILER] Erro ao enviar email: ${erro.message}`)
  }
}

async function enviarEmailAprovado(emailAluno, nomeAluno) {
  if (!emailValido(emailAluno)) {
    console.log(`[MAILER] Email inválido: ${emailAluno}`)
    return
  }

  try {
    await transporter.sendMail({
      from: 'seu-email@pe.senac.br',
      to: emailAluno,
      subject: 'Certificado aprovado!',
      text: `Olá ${nomeAluno}, seu certificado foi aprovado! As horas já foram contabilizadas no sistema.`
    })
    console.log(`[MAILER] Email enviado para ${emailAluno}`)
  } catch (erro) {
    console.log(`[MAILER] Erro ao enviar email: ${erro.message}`)
  }
}

async function enviarEmailReprovado(emailAluno, nomeAluno, motivo) {
  if (!emailValido(emailAluno)) {
    console.log(`[MAILER] Email inválido: ${emailAluno}`)
    return
  }

  try {
    await transporter.sendMail({
      from: 'seu-email@pe.senac.br',
      to: emailAluno,
      subject: 'Certificado reprovado',
      text: `Olá ${nomeAluno}, seu certificado foi reprovado. Motivo: ${motivo}`
    })
    console.log(`[MAILER] Email enviado para ${emailAluno}`)
  } catch (erro) {
    console.log(`[MAILER] Erro ao enviar email: ${erro.message}`)
  }
}

module.exports = { enviarEmailNovaSolicitacao, enviarEmailAprovado, enviarEmailReprovado }