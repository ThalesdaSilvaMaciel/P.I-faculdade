const multer = require('multer')
const fs = require('fs')

if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads')
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const nomeUnico = Date.now() + '-' + file.originalname
    cb(null, nomeUnico)
  }
})

const fileFilter = (req, file, cb) => {
  const tiposPermitidos = ['image/jpeg', 'image/png', 'application/pdf']

  // verifica se o tipo do arquivo é permitido
  if (!tiposPermitidos.includes(file.mimetype)) {
    return cb(new Error('Tipo de arquivo não permitido. Use PDF, JPG ou PNG'), false)
  }

  // verifica se o nome do arquivo tem extensões perigosas
  const extensoesBloqueadas = ['.exe', '.bat', '.sh', '.js', '.php', '.py']
  const nomeArquivo = file.originalname.toLowerCase()
  const temExtensaoPerigosa = extensoesBloqueadas.some(ext => nomeArquivo.endsWith(ext))

  if (temExtensaoPerigosa) {
    return cb(new Error('Arquivo bloqueado por segurança'), false)
  }

  cb(null, true)
}

// limita o tamanho do arquivo a 5MB
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
})

module.exports = { upload }