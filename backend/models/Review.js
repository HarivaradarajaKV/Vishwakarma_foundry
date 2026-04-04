const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['brand', 'product'],
    required: true
  },
  // the product name/title if type is 'product'
  productName: {
    type: String,
    required: function() { return this.type === 'product'; }
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: [true, 'Comment is required'],
    trim: true,
    maxlength: [1000, 'Comment cannot exceed 1000 characters']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    // either user OR guestInfo must be present, handled by route validation
  },
  guestInfo: {
    name: String,
    email: String,
    phone: String
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved' // Default to approved so it shows up immediately, unless moderation is explicitly toggled
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index to quickly fetch reviews for a specific product or brand
reviewSchema.index({ type: 1, productName: 1 });
reviewSchema.index({ status: 1 });
reviewSchema.index({ rating: -1 });

module.exports = mongoose.model('Review', reviewSchema);
