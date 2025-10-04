'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('users', [
      {
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'admin',
        is_guest: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'فاطمة علي',
        email: 'fatima@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'user',
        is_guest: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'محمد السعيد',
        email: 'mohamed@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'user',
        is_guest: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'نور الدين',
        email: 'nour@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'user',
        is_guest: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'سارة أحمد',
        email: 'sara@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'user',
        is_guest: false,
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', null, {});
  }
};
