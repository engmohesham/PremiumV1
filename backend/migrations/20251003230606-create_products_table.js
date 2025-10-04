'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('products', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      slug: {
        type: Sequelize.STRING(300),
        allowNull: true,
        unique: true
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      short_description: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      compare_at_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true
      },
      cost_per_item: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true
      },
      sku: {
        type: Sequelize.STRING(100),
        allowNull: true,
        unique: true
      },
      barcode: {
        type: Sequelize.STRING(100),
        allowNull: true,
        unique: true
      },
      track_quantity: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      weight: {
        type: Sequelize.FLOAT,
        allowNull: true
      },
      weight_unit: {
        type: Sequelize.ENUM('g', 'kg', 'lb', 'oz'),
        defaultValue: 'g'
      },
      status: {
        type: Sequelize.ENUM('draft', 'active', 'archived', 'out_of_stock'),
        defaultValue: 'draft'
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      is_best_seller: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      is_new_arrival: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      is_back_in_stock: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      images: {
        type: Sequelize.JSON,
        defaultValue: '[]'
      },
      tags: {
        type: Sequelize.JSON,
        defaultValue: '[]'
      },
      metadata: {
        type: Sequelize.JSON,
        defaultValue: '{}'
      },
      seasons: {
        type: Sequelize.JSON,
        defaultValue: '[]'
      },
      seo_title: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      seo_description: {
        type: Sequelize.STRING(300),
        allowNull: true
      },
      seo_keywords: {
        type: Sequelize.JSON,
        defaultValue: '[]'
      },
      view_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      sold_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      rating_average: {
        type: Sequelize.FLOAT,
        defaultValue: 0
      },
      rating_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      published_at: {
        type: Sequelize.DATE,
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
    await queryInterface.dropTable('products');
  }
};
