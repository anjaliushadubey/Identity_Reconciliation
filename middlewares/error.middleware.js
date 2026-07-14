const handleDevError = (err, res) => {
    res.status(err.statusCode || 500).json({
        status: err.status || 'error',
        message: err.message,
        error: err,
        stack: err.stack,
    });
};

const handleProdError = (err, res) => {
    if (err.isOperational) {
        return res.status(err.statusCode || 500).json({
            status: err.status || 'error',
            message: err.message,
        });
    }

    return res.status(500).json({
        status: 'error',
        message: 'Something went wrong',
    });
};

const globalErrorHandler = (err, req, res, next) => {
    const error = {
        ...err,
        message: err.message,
        statusCode: err.statusCode || 500,
        status: err.status || 'error',
        isOperational: err.isOperational || false,
    };

    if (process.env.NODE_ENV === 'development') {
        return handleDevError(error, res);
    }

    return handleProdError(error, res);
};

module.exports = globalErrorHandler;
