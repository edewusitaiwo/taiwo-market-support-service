import SupportTicket from '../models/supportTicket.js';
import SupportMessage from '../models/supportMessage.js';
import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/appError.js';
import APIFeatures from '../utils/apiFeatures.js';
import axios from 'axios';
import { publishSupportEvent } from '../helpers/publishSupportEvent.js';

// Helper to generate a unique ticket number
const generateTicketNumber = async () => {
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  const ticketNumber = `SUP-${randomNum}`;
  const existing = await SupportTicket.findOne({ ticketNumber });
  if (existing) {
    return generateTicketNumber();
  }
  return ticketNumber;
};

export const createTicket = catchAsync(async (req, res, next) => {
  const { category, subject, description, order, product } = req.body;

  if (!category || !subject || !description) {
    return next(
      new AppError('Please provide category, subject, and description', 400),
    );
  }

  // Fetch user details from user-service since JWT only contains ID and role
  let userName = req.user.name;
  let userEmail = req.user.email;
  let avatar = req.user.avatar;

  if (!userName || !userEmail) {
    try {
      const userServiceUrl = process.env.USER_SERVICE_URL;
      const response = await axios.get(
        `${userServiceUrl}/api/v1/users/${req.user.id}`,
        {
          headers: { authorization: req.headers.authorization },
        },
      );
      const userData = response.data.data.user || response.data.data;
      userName = userData.name;
      userEmail = userData.email;
      avatar = userData.avatar;
    } catch (err) {
      return next(
        new AppError('Failed to fetch user details from user-service', 500),
      );
    }
  }

  const ticketNumber = await generateTicketNumber();

  const ticket = await SupportTicket.create({
    ticketNumber,
    user: {
      id: req.user.id,
      name: userName,
      avatar: avatar,
      email: userEmail,
    },
    category,
    subject,
    description,
    order: order || null,
    product: product || null,
  });

  await SupportMessage.create({
    ticket: ticket._id,
    sender: req.user.id,
    senderType: 'user',
    message: description,
  });

  try {
    const adminResponse = await axios.get(
      `${process.env.USER_SERVICE_URL}/api/v1/users?role=admin`,
      {
        headers: { authorization: req.headers.authorization },
      },
    );

    const admins = adminResponse.data.data.users;

    admins.forEach((admin) => {
      publishSupportEvent('support.ticket.created', ticket, admin._id);
    });
  } catch (error) {
    console.error(error.message);
  }

  res.status(201).json({
    status: 'success',
    data: {
      ticket,
    },
  });
});

export const getMyTickets = catchAsync(async (req, res, next) => {
  const tickets = await SupportTicket.find({ 'user.id': req.user.id }).sort(
    '-createdAt',
  );

  res.status(200).json({
    status: 'success',
    results: tickets.length,
    data: {
      tickets,
    },
  });
});

export const getTicket = catchAsync(async (req, res, next) => {
  const { ticketId } = req.params;

  // Find the ticket by ID
  const ticket = await SupportTicket.findById(ticketId);

  if (!ticket) {
    return next(new AppError('No support ticket found with that ID', 404));
  }

  // Security check: If the user is a customer, ensure they own the ticket
  if (
    req.user.role === 'customer' &&
    ticket.user.id.toString() !== req.user.id
  ) {
    return next(
      new AppError('You do not have permission to view this ticket', 403),
    );
  }

  // Fetch all conversation messages for this ticket
  const messages = await SupportMessage.find({ ticket: ticket._id }).sort(
    'createdAt',
  );

  res.status(200).json({
    status: 'success',
    data: {
      ticket,
      messages,
    },
  });
});

export const getTicketAdmin = catchAsync(async (req, res, next) => {
  const { ticketId } = req.params;

  const ticket = await SupportTicket.findById(ticketId);

  if (!ticket) {
    return next(new AppError('No support ticket found with that ID', 404));
  }

  if (req.user.role === 'admin') {
    return next(
      new AppError('You do not have permission to view this ticket', 403),
    );
  }

  const messages = await SupportMessage.find({ ticket: ticket._id }).sort(
    'createdAt',
  );

  res.status(200).json({
    status: 'success',
    data: {
      ticket,
      messages,
    },
  });
});

export const addMessage = catchAsync(async (req, res, next) => {
  const { ticketId } = req.params;
  const { message } = req.body;

  if (!message) {
    return next(new AppError('Please provide a message text', 400));
  }

  const ticket = await SupportTicket.findById(ticketId);

  if (!ticket) {
    return next(new AppError('No support ticket found with that ID', 404));
  }

  const isAdmin = req.user.role === 'admin' || req.user.role === 'support';
  if (!isAdmin && ticket.user.id.toString() !== req.user.id) {
    return next(
      new AppError('You do not have permission to reply to this ticket', 403),
    );
  }

  const senderType = isAdmin ? 'admin' : 'user';

  const supportMessage = await SupportMessage.create({
    ticket: ticket._id,
    sender: req.user.id,
    senderType,
    message,
  });

  if (
    !isAdmin &&
    (ticket.status === 'resolved' || ticket.status === 'closed')
  ) {
    ticket.status = 'in_progress';
    await ticket.save();
  } else if (isAdmin && ticket.status === 'open') {
    ticket.status = 'in_progress';
    await ticket.save();
  }

  try {
    const token = req.headers.authorization;

    if (isAdmin) {
      publishSupportEvent(
        'support.ticket.replied',
        { ...ticket.toObject(), supportMessage },
        ticket.user.id,
      );
    } else {
      const adminResponse = await axios.get(
        `${process.env.USER_SERVICE_URL}/api/v1/users?role=admin`,
        {
          headers: { Authorization: token },
        },
      );

      const admins = adminResponse.data.data.users || [];
      admins.forEach((admin) => {
        publishSupportEvent(
          'support.ticket.replied',
          { ...ticket.toObject(), supportMessage },
          admin._id,
        );
      });
    }
  } catch (err) {
    console.error('Failed to publish support reply event:', err.message);
  }

 

  res.status(201).json({
    status: 'success',
    data: {
      message: supportMessage,
    },
  });
});

export const getAllTicketsAdmin = catchAsync(async (req, res, next) => {
  // Pass SupportTicket.find() and req.query into APIFeatures
  const features = new APIFeatures(SupportTicket.find(), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();

  const tickets = await features.query;

  if (!tickets || tickets.length === 0) {
    return next(
      new AppError('No support tickets found matching the criteria', 404),
    );
  }

  res.status(200).json({
    status: 'success',
    results: tickets.length,
    data: {
      tickets,
    },
  });
});

export const updateTicketStatus = catchAsync(async (req, res, next) => {
  const { ticketId } = req.params;
  const { status, priority } = req.body;

  const ticket = await SupportTicket.findById(ticketId);

  if (!ticket) {
    return next(new AppError('No support ticket found with that ID', 404));
  }

  // Update fields if provided
  if (status) ticket.status = status;
  if (priority) ticket.priority = priority;

  await ticket.save();

  res.status(200).json({
    status: 'success',
    data: {
      ticket,
    },
  });
});
