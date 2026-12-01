const mongoose = require('mongoose');
const num = { type: Number, default: 0 };
module.exports = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  profile: {
    monthlyIncome: num, savings: num, debt: num,
    monthlyDebtPayment: num, goalAmount: num, goalName: { type: String, default: '' },
  },
}, { timestamps: true }));
