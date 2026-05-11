const express = require('express')
const router = express.Router()
const coordenadorController = require('../controllers/coordenadorController')

router.get('/', coordenadorController.listar)
router.post('/', coordenadorController.cadastrar)
router.put('/:id', coordenadorController.atualizar)
router.delete('/:id', coordenadorController.excluir)

module.exports = router
