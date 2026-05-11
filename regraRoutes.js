const express = require('express')
const router = express.Router()
const regraController = require('../controllers/regraController')

router.get('/:cursoId', regraController.listar)   // lista regras de um curso
router.post('/', regraController.cadastrar)        // cadastra nova regra
router.patch('/:id', regraController.atualizar)   // atualiza limite de horas

module.exports = router