const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const eventUserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide your full name']
  },
  email: { 
    type: String, 
    required: [true, 'Please provide an email'], 
    unique: true, 
    lowercase: true
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6
  },
  phone: {
    type: String,
    required: [true, 'Please provide a phone number']
  },
  officialId: {
    type: String,
    required: [true, 'Please provide your official ID'],
    unique: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationCode: String,
  verificationExpires: Date,
  refreshJti: String
}, { 
  timestamps: true 
});


eventUserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

eventUserSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

module.exports = mongoose.model('EventUser', eventUserSchema);