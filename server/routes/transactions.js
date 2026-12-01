const router = require('express').Router();
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');
router.use(auth);

router.get('/', async (req, res) => {
  try {
    const query = { user: req.userId };
    if (req.query.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month)) {
      const [year, month] = req.query.month.split('-').map(Number);
      const start = new Date(Date.UTC(year, month - 1, 1));
      const end = new Date(Date.UTC(year, month, 1));
      query.date = { $gte: start, $lt: end };
    }
    const transactions = await Transaction.find(query).sort({ date: -1 }).limit(1000);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Unable to retrieve transactions.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { type, category, amount, date, note } = req.body;
    const cleanCategory = String(category || '').trim();
    const value = Number(amount);
    if (!['income', 'expense'].includes(type) || !Number.isFinite(value) || value <= 0) {
      return res.status(400).json({ message: 'Choose a valid type and enter an amount greater than zero.' });
    }
    if (!cleanCategory || cleanCategory.length > 50) {
      return res.status(400).json({ message: 'Enter a category (maximum 50 characters).' });
    }
    const transaction = await Transaction.create({
      user: req.userId,
      type,
      category: cleanCategory,
      amount: value,
      date: date || Date.now(),
      note: String(note || '').trim().slice(0, 200),
    });
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: 'Unable to save this transaction.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid transaction ID.' });
    }
    const allowed = ['type', 'category', 'amount', 'date', 'note'];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });
    if (updates.type !== undefined && !['income', 'expense'].includes(updates.type)) {
      return res.status(400).json({ message: 'Invalid transaction type.' });
    }
    if (updates.amount !== undefined) {
      updates.amount = Number(updates.amount);
      if (!Number.isFinite(updates.amount) || updates.amount <= 0) {
        return res.status(400).json({ message: 'Amount must be greater than zero.' });
      }
    }
    if (updates.category !== undefined) {
      updates.category = String(updates.category).trim();
      if (!updates.category || updates.category.length > 50) {
        return res.status(400).json({ message: 'Enter a valid category.' });
      }
    }
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    transaction ? res.json(transaction) : res.status(404).json({ message: 'Transaction not found.' });
  } catch (error) {
    res.status(400).json({ message: 'Unable to update transaction.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid transaction ID.' });
    }
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.userId });
    transaction ? res.json({ ok: true }) : res.status(404).json({ message: 'Transaction not found.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to delete transaction.' });
  }
});

module.exports = router;
