import jwt from 'jsonwebtoken';
import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';

const signToken = (id, secret, expiresIn) => {
  return jwt.sign({ id }, secret, { expiresIn });
};

const getAuthTokensAndUser = (user) => {
  const accessToken = signToken(
    user.id,
    process.env.JWT_SECRET,
    process.env.JWT_EXPIRES_IN || '1d'
  );
  const refreshToken = signToken(
    user.id,
    process.env.JWT_REFRESH_SECRET,
    process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  );

  const userJson = user.toJSON();
  delete userJson.password_hash;

  return {
    user: userJson,
    accessToken,
    refreshToken
  };
};

export const signUpUser = async (data) => {
  const { first_name, last_name, email, phone, password, role } = data;
  if (role === 'Admin') {
    throw new AppError('Direct registration as Administrator is not permitted.', 400);
  }

  if (role === 'Vendor') {
    if (!data.business_name) {
      throw new AppError('Business name is required for Vendor registration.', 400);
    }
    if (!data.tin_number) {
      throw new AppError('TIN number is required for Vendor registration.', 400);
    }
  }

  return db.sequelize.transaction(async (t) => {
    const newUser = await db.User.create(
      {
        first_name,
        last_name,
        email,
        phone,
        password_hash: password,
        role: role || 'Customer'
      },
      { transaction: t }
    );

    if (role === 'Vendor') {
      await db.Vendor.create(
        {
          user_id: newUser.id,
          business_name: data.business_name,
          tin_number: data.tin_number,
          vrn_number: data.vrn_number || null,
          business_license: data.business_license || null,
          contact_phone: data.contact_phone || phone,
          contact_email: data.contact_email || email,
          status: data.status || 'Approved'
        },
        { transaction: t }
      );
    }

    return getAuthTokensAndUser(newUser);
  });
};

export const loginUser = async (email, password) => {
  if (!email || !password) {
    throw new AppError('Please provide email and password.', 400);
  }

  const user = await db.User.findOne({ where: { email } });

  if (!user || !(await user.validatePassword(password))) {
    throw new AppError('Incorrect email or password.', 401);
  }

  if (user.status !== 'Active') {
    throw new AppError('Your account has been suspended or deactivated.', 403);
  }

  user.last_login_at = new Date();
  await user.save({ hooks: false });

  return getAuthTokensAndUser(user);
};

export const refreshAccessToken = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError('Please provide refresh token.', 400);
  }

  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

  const user = await db.User.findByPk(decoded.id);
  if (!user) {
    throw new AppError('The user belonging to this token no longer exists.', 401);
  }

  if (user.status !== 'Active') {
    throw new AppError('Your account is currently inactive.', 403);
  }

  const accessToken = signToken(
    user.id,
    process.env.JWT_SECRET,
    process.env.JWT_EXPIRES_IN || '1d'
  );

  return {
    accessToken
  };
};
