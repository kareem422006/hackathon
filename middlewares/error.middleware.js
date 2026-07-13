const AppError = require('../utils/appError');
const httpStatus = require('../utils/httpStatus');

const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || httpStatus.ERROR;

  res.status(err.statusCode).json({
    status: err.status,
    message: err.message
  });
};

const notFoundHandler = (req, res, next) => {
  next(new AppError(`The route ${req.originalUrl} does not exist on this server.`, 404));
};

module.exports = {
  globalErrorHandler,
  notFoundHandler
};