const express = require('express');

require('dotenv').config();
const routes = require('./routers');
const globalErrorHandler = require('./middlewares/error.middleware');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).json({
        status: 'success',
    });
});

app.use('/', routes);
app.use(globalErrorHandler);

module.exports = app;
