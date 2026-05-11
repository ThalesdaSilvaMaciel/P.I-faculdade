const express = require('express')
const router = express.Router()
const certificadoController = require('../controllers/certificadoController')
const { upload } = require('../utils/upload')

router.get('/', certificadoController.listar)
router.post('/', upload.single('certificado'), certificadoController.upload)
router.get('/horas/:alunoId', certificadoController.buscarHoras)
router.patch('/:id/aprovar', certificadoController.aprovar)
router.patch('/:id/reprovar', certificadoController.reprovar)

module.exports = router