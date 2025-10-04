'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('categories', [
      {
        name: 'قمصان صيفية',
        slug: 'summer-tshirts',
        description: 'قمصان مريحة ومناسبة للصيف',
        image: '/images/categories/summer.jpg',
        is_active: true,
        meta_title: 'قمصان صيفية - متجر PREMIUM',
        meta_description: 'أفضل القمصان الصيفية بجودة عالية',
        display_order: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'قمصان شتوية',
        slug: 'winter-tshirts',
        description: 'قمصان دافئة ومناسبة للشتاء',
        image: '/images/categories/winter.jpg',
        is_active: true,
        meta_title: 'قمصان شتوية - متجر PREMIUM',
        meta_description: 'أفضل القمصان الشتوية بجودة عالية',
        display_order: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'قمصان رياضية',
        slug: 'sports-tshirts',
        description: 'قمصان مخصصة للرياضة والأنشطة البدنية',
        image: '/images/categories/sports.jpg',
        is_active: true,
        meta_title: 'قمصان رياضية - متجر PREMIUM',
        meta_description: 'قمصان رياضية عالية الجودة',
        display_order: 3,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'قمصان رسمية',
        slug: 'formal-tshirts',
        description: 'قمصان أنيقة ومناسبة للمناسبات الرسمية',
        image: '/images/categories/formal.jpg',
        is_active: true,
        meta_title: 'قمصان رسمية - متجر PREMIUM',
        meta_description: 'قمصان رسمية أنيقة وعصرية',
        display_order: 4,
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('categories', null, {});
  }
};
