const express = require('express');
const identifyRouter = require('./identify.routes');

const router = express.Router();

router.use('/', identifyRouter);

module.exports = router;
