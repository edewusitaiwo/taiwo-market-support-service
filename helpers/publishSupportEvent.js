import { EXCHANGE_NAME, getChannel } from '../utils/rabbitmq.js';

export const publishSupportEvent = (routingKey, ticket, recipientId) => {
  const channel = getChannel();

  if (!channel) {
    throw new Error('Rabbit channel has not been initialized');
  }

  const payload = {
    ticketId: ticket._id,
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    userId: recipientId,
  };

  channel.publish(
    EXCHANGE_NAME,
    routingKey,
    Buffer.from(JSON.stringify(payload)),
  );
};
