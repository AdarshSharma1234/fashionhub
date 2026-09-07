const { error } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return error(res, err.message, 422);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return error(res, 'Duplicate entry found', 409);
  }

  return error(res, err.message || 'Internal server error', err.statusCode || 500);
};

const notFound = (req, res) => {
  return error(res, `Route ${req.originalUrl} not found`, 404);
};

module.exports = { errorHandler, notFound };
