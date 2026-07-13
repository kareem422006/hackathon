const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const hackathonTeamSchema = new mongoose.Schema({
  leader: {
    name: { 
      type: String, 
      required: [true, 'Leader name is required']
    },
    email: { 
      type: String, 
      required: [true, 'Leader email is required'], 
      unique: true, 
      lowercase: true
    },
    phone: { 
      type: String, 
      required: [true, 'Leader phone is required']
    },
    university: { type: String, required: [true, 'University is required'] },
    college: { type: String, required: [true, 'College is required'] },
    major: { type: String, required: [true, 'Major is required'] },
    universityId: { type: String, required: true }
  },
  password: { 
    type: String, 
    required: [true, 'Provide a password'],
    minlength: 6 
  },
  teamMembers: [{ 
    type: String,
  }],
  category: {
    type: String,
    required: [true, 'select a problem category'],
    enum: {
      values: ['choice_1', 'choice_2', 'choice_3'],
      message: 'Must be one of the provided catigories'
    }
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

hackathonTeamSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

hackathonTeamSchema.methods.correctPassword = async function(candidatePassword, teamPassword) {
  return await bcrypt.compare(candidatePassword, teamPassword);
};

module.exports = mongoose.model('HackathonTeam', hackathonTeamSchema);