'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('orders', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id'
        }
      },
      customer_name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      customer_email: {
        type: Sequelize.STRING,
        allowNull: false
      },
      phone1: {
        type: Sequelize.STRING,
        allowNull: false
      },
      phone2: {
        type: Sequelize.STRING,
        allowNull: true
      },
      shipping_address_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'addresses',
          key: 'id'
        }
      },
      billing_address_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'addresses',
          key: 'id'
        }
      },
      shipping_address: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      shipping_city: {
        type: Sequelize.STRING,
        allowNull: true
      },
      shipping_area: {
        type: Sequelize.STRING,
        allowNull: true
      },
      billing_address: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      billing_city: {
        type: Sequelize.STRING,
        allowNull: true
      },
      billing_area: {
        type: Sequelize.STRING,
        allowNull: true
      },
      order_number: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      total_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      shipping_cost: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        allowNull: false
      },
      discount_amount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        allowNull: false
      },
      tax_amount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        allowNull: false
      },
      final_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'),
        defaultValue: 'pending'
      },
      payment_method: {
        type: Sequelize.ENUM('cash', 'credit_card', 'bank_transfer', 'wallet'),
        allowNull: false
      },
      payment_status: {
        type: Sequelize.ENUM('pending', 'paid', 'failed', 'refunded', 'partially_refunded'),
        defaultValue: 'pending'
      },
      payment_transaction_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      tracking_number: {
        type: Sequelize.STRING,
        allowNull: true
      },
      shipping_company: {
        type: Sequelize.STRING,
        allowNull: true
      },
      tracking_url: {
        type: Sequelize.STRING,
        allowNull: true
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      admin_notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      is_gift: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      gift_message: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      coupon_code: {
        type: Sequelize.STRING,
        allowNull: true
      },
      ip_address: {
        type: Sequelize.STRING,
        allowNull: true
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true
      }
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('orders');
  }
};
