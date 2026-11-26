const { error } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return error(res, err.message, 422);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return error(res, 'Duplicate entry found', 409);
  }

  const status = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const message = status >= 500 && isProd ? 'Internal server error' : (err.message || 'Internal server error');
  return error(res, message, status);
};

const notFound = (req, res) => {
  return error(res, `Route ${req.originalUrl} not found`, 404);
};

module.exports = { errorHandler, notFound };
