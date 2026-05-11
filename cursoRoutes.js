const express = require('express')
const router = express.Router()
const cursoController = require('../controllers/cursoController')

router.get('/', cursoController.listar)
router.post('/', cursoController.cadastrar)
router.put('/:id', cursoController.atualizar)
router.delete('/:id', cursoController.excluir)
router.put('/:id/regras', cursoController.configurarRegras)
router.get('/:id/regras', cursoController.listarRegras)

module.exports = router
