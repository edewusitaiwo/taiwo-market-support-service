import mongoose from 'mongoose';

const supportMessageSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.ObjectId,
      ref: 'SupportTicket',
      required: [true, 'Message must belong to a support ticket'],
    },
    sender: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: [true, 'Message must have a sender'],
    },
    senderType: {
      type: String,
      enum: ['user', 'admin'],
      required: [true, 'Sender type must be either user or admin'],
    },
    message: {
      type: String,
      required: [true, 'Message text cannot be empty'],
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

const SupportMessage = mongoose.model('SupportMessage', supportMessageSchema);

export default SupportMessage;
