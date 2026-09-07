const getFileUrl = (req, filename, folder = 'general') => {
  if (!filename) return null;
  if (filename.startsWith('http')) return filename;
  return `${req.protocol}://${req.get('host')}/uploads/${folder}/${filename}`;
};

const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 12));
  const offset = (page - 1) * limit;
  // mysql2 prepared statements do not support LIMIT/OFFSET placeholders
  const limitSql = `LIMIT ${limit} OFFSET ${offset}`;
  return { page, limit, offset, limitSql };
};

module.exports = { getFileUrl, getPagination };
