import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';

/**
 * Retrieves the vendor profile for a user, or creates a default one if the user
 * has the 'Vendor' role but no profile exists in the database.
 * @param {Object} user - User record from the database.
 * @returns {Promise<Object>} Vendor model instance.
 */
export const getOrCreateVendorForUser = async (user) => {
  let vendor = await db.Vendor.findOne({ where: { user_id: user.id } });
  
  if (!vendor) {
    if (user.role === 'Vendor') {
      vendor = await db.Vendor.create({
        user_id: user.id,
        business_name: `${user.first_name || 'Vendor'}'s Business`,
        tin_number: `TIN-${Math.floor(100000000 + Math.random() * 900000000)}`,
        contact_phone: user.phone || '+255700000000',
        contact_email: user.email,
        status: 'Approved' // Auto-approve for seamless usage/testing
      });
    } else {
      throw new AppError('Vendor profile not found for this user.', 400);
    }
  }
  
  return vendor;
};
