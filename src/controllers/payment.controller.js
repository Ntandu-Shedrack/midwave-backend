import * as paymentService from '../services/payment.service.js';

export const processCheckout = async (req, res, next) => {
  try {
    const result = await paymentService.checkoutPayment(req.user.id, req.body);
    res.status(200).json({
      status: 'success',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const getPayment = async (req, res, next) => {
  try {
    const payment = await paymentService.getPaymentDetails(req.params.id, req.user);
    res.status(200).json({
      status: 'success',
      data: { payment }
    });
  } catch (error) {
    next(error);
  }
};
