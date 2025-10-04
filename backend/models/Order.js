const { DataTypes } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define('Order', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true, // للسماح بالطلبات الضيفية
      references: {
        model: 'users',
        key: 'id'
      }
    },
    // معلومات العميل
    customerName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    customerEmail: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: true
      }
    },
    phone1: {
      type: DataTypes.STRING,
      allowNull: false
    },
    phone2: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // معلومات الشحن
    shippingAddressId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'addresses',
        key: 'id'
      }
    },
    billingAddressId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'addresses',
        key: 'id'
      }
    },
    // معلومات الشحن (للطلبات الضيفية)
    shippingAddress: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    shippingCity: {
      type: DataTypes.STRING,
      allowNull: true
    },
    shippingArea: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // معلومات الفاتورة
    billingAddress: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    billingCity: {
      type: DataTypes.STRING,
      allowNull: true
    },
    billingArea: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // معلومات الطلب
    orderNumber: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    shippingCost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false
    },
    discountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false
    },
    taxAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false
    },
    finalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'),
      defaultValue: 'pending'
    },
    // معلومات الدفع
    paymentMethod: {
      type: DataTypes.ENUM('cash', 'credit_card', 'bank_transfer', 'wallet'),
      allowNull: false
    },
    paymentStatus: {
      type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded', 'partially_refunded'),
      defaultValue: 'pending'
    },
    paymentTransactionId: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // معلومات التتبع
    trackingNumber: {
      type: DataTypes.STRING,
      allowNull: true
    },
    shippingCompany: {
      type: DataTypes.STRING,
      allowNull: true
    },
    trackingUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // معلومات إضافية
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    adminNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'ملاحظات خاصة بفريق العمل'
    },
    isGift: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    giftMessage: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    couponCode: {
      type: DataTypes.STRING,
      allowNull: true
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'orders',
    timestamps: true,
    underscored: true,
    paranoid: true,
    hooks: {
      beforeCreate: async (order) => {
        if (!order.orderNumber) {
          // إنشاء رقم طلب فريد
          const date = new Date();
          const year = date.getFullYear().toString().slice(-2);
          const month = (date.getMonth() + 1).toString().padStart(2, '0');
          const random = Math.floor(1000 + Math.random() * 9000);
          order.orderNumber = `ORD-${year}${month}${random}`;
        }
        
        // حساب المبلغ النهائي إذا لم يتم تحديده
        if (order.finalAmount === undefined) {
          order.finalAmount = (order.totalAmount || 0) + 
                            (order.shippingCost || 0) + 
                            (order.taxAmount || 0) - 
                            (order.discountAmount || 0);
        }
      }
    }
  });

  Order.associate = (models) => {
    Order.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'SET NULL'
    });

    Order.hasMany(models.OrderItem, {
      foreignKey: 'orderId',
      as: 'items',
      onDelete: 'CASCADE'
    });

    Order.belongsTo(models.Address, {
      foreignKey: 'shippingAddressId',
      as: 'shippingAddressInfo',
      onDelete: 'SET NULL'
    });

    Order.belongsTo(models.Address, {
      foreignKey: 'billingAddressId',
      as: 'billingAddressInfo',
      onDelete: 'SET NULL'
    });
  };

  return Order;
};
