const router = require('express').Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');
const { analyze } = require('../utils/analysis');

router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const txs = await Transaction.find({ user: req.userId }).sort({ date: 1 });
    const report = analyze(user.profile || {}, txs, req.query.month, req.query.year);
    res.json(report);
  } catch (error) {
    res.status(500).json({ message: 'Unable to calculate financial insights.' });
  }
});

module.exports = router;
