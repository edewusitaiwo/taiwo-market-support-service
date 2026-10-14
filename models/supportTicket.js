import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      id: {
        type: mongoose.Schema.ObjectId,
        required: [true, 'Support ticket must belong to a user'],
      },
      name: {
        type: String,
        required: [true, 'User name is required'],
      },
      email: {
        type: String,
        required: [true, 'User email is required'],
      },
      avatar: {
        type: String,
        default: null,
      },
    },
    category: {
      type: String,
      required: [true, 'Support ticket category is required'],
      enum: {
        values: [
          'ORDER_NOT_RECEIVED',
          'ORDER_DELAYED',
          'WRONG_ITEM',
          'MISSING_ITEM',
          'DAMAGED_ITEM',
          'PAYMENT_PROBLEM',
          'REFUND_PROBLEM',
          'PRODUCT_QUESTION',
          'PRODUCT_AVAILABILITY',
          'ACCOUNT_PROBLEM',
          'DELIVERY_QUESTION',
          'WEBSITE_PROBLEM',
          'GENERAL_INQUIRY',
          'COMPLAINT',
          'OTHER',
        ],
        message: 'Invalid support category',
      },
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [150, 'Subject cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Initial description/message is required'],
      trim: true,
    },
    order: {
      type: String,
      default: null,
    },
    product: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
  },
  {
    timestamps: true,
  },
);

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);

export default SupportTicket;
