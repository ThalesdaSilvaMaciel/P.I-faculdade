const express = require('express')
const router = express.Router()
const metricaController = require('../controllers/metricaController')

router.get('/', metricaController.buscar)

module.exports = router