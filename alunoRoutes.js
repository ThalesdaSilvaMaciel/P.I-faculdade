const express = require('express')
const router = express.Router()
const alunoController = require('../controllers/alunoController')

router.get('/', alunoController.listar)
router.post('/', alunoController.cadastrar)
router.put('/:id', alunoController.editar)
router.delete('/:id', alunoController.excluir)

module.exports = router
