module.exports = (sequelize, DataTypes) => {
  const Address = sequelize.define('Address', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    // معلومات العنوان
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'عنوان مميز للعنوان مثل: المنزل، العمل، إلخ'
    },
    recipientName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: false
    },
    alternativePhone: {
      type: DataTypes.STRING,
      allowNull: true
    },
    country: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'مصر'
    },
    city: {
      type: DataTypes.STRING,
      allowNull: false
    },
    area: {
      type: DataTypes.STRING,
      allowNull: false
    },
    street: {
      type: DataTypes.STRING,
      allowNull: false
    },
    buildingNumber: {
      type: DataTypes.STRING,
      allowNull: true
    },
    floor: {
      type: DataTypes.STRING,
      allowNull: true
    },
    apartment: {
      type: DataTypes.STRING,
      allowNull: true
    },
    landmark: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'أقرب علامة مميزة للعنوان'
    },
    postalCode: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'هل هو العنوان الافتراضي للمستخدم؟'
    },
    addressType: {
      type: DataTypes.ENUM('home', 'work', 'other'),
      defaultValue: 'home'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'ملاحظات إضافية حول العنوان'
    }
  }, {
    tableName: 'addresses',
    timestamps: true,
    underscored: true,
    paranoid: true,
    indexes: [
      {
        fields: ['user_id']
      },
      {
        fields: ['is_default']
      }
    ]
  });

  Address.associate = (models) => {
    Address.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'CASCADE'
    });

    Address.hasMany(models.Order, {
      foreignKey: 'shippingAddressId',
      as: 'shippingOrders'
    });

    Address.hasMany(models.Order, {
      foreignKey: 'billingAddressId',
      as: 'billingOrders'
    });
  };

  // Hook before create to handle default address
  Address.beforeCreate(async (address, options) => {
    if (address.isDefault) {
      await Address.update(
        { isDefault: false },
        {
          where: { userId: address.userId },
          transaction: options.transaction
        }
      );
    }
  });

  // Hook before update to handle default address
  Address.beforeUpdate(async (address, options) => {
    if (address.isDefault && address._previousDataValues.isDefault === false) {
      await Address.update(
        { isDefault: false },
        {
          where: {
            userId: address.userId,
            id: { [sequelize.Sequelize.Op.ne]: address.id }
          },
          transaction: options.transaction
        }
      );
    }
  });

  return Address;
};
