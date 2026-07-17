import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';

export const checkoutPayment = async (userId, data) => {
  const { order_id, payment_method, provider, phone_number } = data;

  // Retrieve order
  const order = await db.Order.findByPk(order_id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  // Verify ownership
  if (order.user_id !== userId) {
    throw new AppError('You do not have permission to pay for this order.', 403);
  }

  if (order.payment_status === 'Paid') {
    throw new AppError('This order has already been paid.', 400);
  }

  const transaction_reference = `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  return db.sequelize.transaction(async (t) => {
    // 1. Create Payment
    const payment = await db.Payment.create(
      {
        order_id,
        payment_method,
        amount: order.total_amount,
        status: 'Pending',
        transaction_reference
      },
      { transaction: t }
    );

    let mmTxn = null;
    if (payment_method === 'Mobile Money') {
      mmTxn = await db.MobileMoneyTransaction.create(
        {
          payment_id: payment.id,
          provider,
          phone_number,
          amount: order.total_amount,
          status: 'Pending'
        },
        { transaction: t }
      );
    }

    // 2. Simulate Payment Gateway (Success/Failure simulation)
    // If phone number ends with '999' or notes contain 'fail', simulate failure.
    const isSuccess = !(
      (phone_number && phone_number.endsWith('999')) ||
      (order.notes && order.notes.toLowerCase().includes('fail'))
    );

    if (isSuccess) {
      // Success flow
      payment.status = 'Completed';
      payment.paid_at = new Date();
      payment.gateway_response = {
        message: 'Transaction authorized successfully.',
        code: '200',
        receipt_no: `REC-${Date.now()}`
      };
      await payment.save({ transaction: t });

      if (mmTxn) {
        mmTxn.status = 'Completed';
        mmTxn.transaction_id = `MM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
        mmTxn.raw_response = payment.gateway_response;
        await mmTxn.save({ transaction: t });
      }

      order.payment_status = 'Paid';
      order.order_status = 'Processing';
      await order.save({ transaction: t });

      return {
        payment,
        order_status: order.order_status,
        payment_status: order.payment_status,
        mobile_money_transaction: mmTxn
      };
    } else {
      // Failure flow
      payment.status = 'Failed';
      payment.gateway_response = {
        message: 'Transaction declined. Insufficient funds or timeout.',
        code: '402'
      };
      await payment.save({ transaction: t });

      if (mmTxn) {
        mmTxn.status = 'Failed';
        mmTxn.raw_response = payment.gateway_response;
        await mmTxn.save({ transaction: t });
      }

      order.payment_status = 'Failed';
      await order.save({ transaction: t });

      throw new AppError('Payment processing failed. Please try again with a different payment source.', 400);
    }
  });
};

export const getPaymentDetails = async (id, user) => {
  const payment = await db.Payment.findByPk(id, {
    include: [
      {
        model: db.Order,
        as: 'order',
        attributes: ['id', 'order_number', 'user_id']
      },
      {
        model: db.MobileMoneyTransaction,
        as: 'mobileMoneyTransaction'
      }
    ]
  });

  if (!payment) {
    throw new AppError('Payment record not found.', 404);
  }

  // Authorization check
  if (user.role === 'Customer' && payment.order.user_id !== user.id) {
    throw new AppError('You do not have permission to view this payment details.', 403);
  }

  return payment;
};
