const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, profile: u.profile });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6)
      return res.status(400).json({ message: 'Name, email and a 6+ char password are required' });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
    res.json({ token: sign(user), user: pub(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password)))
      return res.status(400).json({ message: 'Invalid email or password' });
    res.json({ token: sign(user), user: pub(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(pub(user));
});

router.put('/profile', auth, async (req, res) => {
  const keys = ['monthlyIncome', 'savings', 'debt', 'monthlyDebtPayment', 'goalAmount'];
  const profile = {};
  keys.forEach((k) => (profile[k] = Math.max(0, Number(req.body[k]) || 0)));
  profile.goalName = req.body.goalName || '';
  const user = await User.findByIdAndUpdate(req.userId, { profile }, { new: true });
  res.json(pub(user));
});

module.exports = router;
