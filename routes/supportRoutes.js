import express from 'express';
import {
  addMessage,
  createTicket,
  getAllTicketsAdmin,
  getMyTickets,
  getTicket,
  getTicketAdmin,
  updateTicketStatus,
} from '../controllers/supportController.js';
import { protect } from '../middleware.js';

const router = express.Router();

router.use(protect);

router.route('/').post(createTicket).get(getMyTickets);

router.route('/admins-all-tickets').get(getAllTicketsAdmin);

router
  .route('/:ticketId')
  .get(getTicket)
  .get(getTicketAdmin)
  .post(addMessage)
  .patch(updateTicketStatus);

export default router;
