module.exports = (sequelize, DataTypes) => {
  const OrderItem = sequelize.define('OrderItem', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id'
      }
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: true, // يمكن أن يكون المنتج مخصصًا
      references: {
        model: 'products',
        key: 'id'
      }
    },
    // معلومات المنتج الأساسية
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1
      }
    },
    // خيارات المنتج
    size: {
      type: DataTypes.STRING,
      allowNull: false
    },
    color: {
      type: DataTypes.STRING,
      allowNull: false
    },
    style: {
      type: DataTypes.ENUM('slim', 'oversize'),
      allowNull: false
    },
    // صور المنتج
    frontImage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    backImage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    leftSleeveImage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    rightSleeveImage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // إعدادات التصميم
    designSettings: {
      type: DataTypes.TEXT, // JSON string for design settings
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('designSettings');
        return rawValue ? JSON.parse(rawValue) : null;
      },
      set(value) {
        this.setDataValue('designSettings', JSON.stringify(value));
      }
    },
    // معلومات إضافية
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    isCustom: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'order_items',
    timestamps: true,
    underscored: true,
    paranoid: true
  });

  OrderItem.associate = (models) => {
    OrderItem.belongsTo(models.Order, {
      foreignKey: 'orderId',
      as: 'order',
      onDelete: 'CASCADE'
    });

    OrderItem.belongsTo(models.Product, {
      foreignKey: 'productId',
      as: 'product',
      onDelete: 'SET NULL'
    });
  };

  return OrderItem;
};
