const jwt = require('jsonwebtoken');
module.exports = (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authenticated' });
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret').id;
    next();
  } catch { res.status(401).json({ message: 'Invalid token' }); }
};
