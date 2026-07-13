const httpStatus = require('./httpStatus');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? httpStatus.FAIL : httpStatus.ERROR;  
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);//to not show the constructor when showing the path of the error 
  }
}

module.exports = AppError;