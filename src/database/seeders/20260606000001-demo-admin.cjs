'use strict';

const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface, Sequelize) {
    // Generate a secure hashed password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123', salt);

    // Insert the test admin user
    await queryInterface.bulkInsert('users', [{
      id: uuidv4(),
      first_name: 'Admin',
      last_name: 'User',
      email: 'admin@example.com',
      phone: '+15550199', // Random test phone number
      password_hash: passwordHash,
      role: 'Admin',
      status: 'Active',
      created_at: new Date(),
      updated_at: new Date()
    }], {});
  },

  async down(queryInterface, Sequelize) {
    // Clean up the test admin user
    await queryInterface.bulkDelete('users', { email: 'admin@example.com' }, {});
  }
};
