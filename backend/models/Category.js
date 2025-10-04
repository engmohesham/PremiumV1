module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define('Category', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    image: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    parentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'categories', // اسم الجدول في قاعدة البيانات
        key: 'id'
      }
    },
    metaTitle: {
      type: DataTypes.STRING,
      allowNull: true
    },
    metaDescription: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    metaKeywords: {
      type: DataTypes.STRING,
      allowNull: true
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    }
  }, {
    tableName: 'categories',
    timestamps: true,
    underscored: true,
    paranoid: true
  });

  // العلاقات
  Category.associate = (models) => {
    // علاقة الفئة الأب بالفرعية
    Category.hasMany(models.Category, {
      as: 'children',
      foreignKey: 'parentId',
      onDelete: 'SET NULL'
    });

    // علاقة الفئة الأب (عكسية)
    Category.belongsTo(models.Category, {
      as: 'parent',
      foreignKey: 'parentId',
      onDelete: 'SET NULL'
    });

    // علاقة الفئات بالمنتجات
    Category.hasMany(models.Product, {
      foreignKey: 'categoryId',
      as: 'products'
    });
  };

  // Hook قبل الحفظ لإنشاء slug
  Category.beforeCreate(async (category) => {
    if (!category.slug) {
      // إنشاء slug من الاسم إذا لم يتم توفيره
      category.slug = category.name
        .toLowerCase()
        .replace(/[^\w\u0600-\u06FF\s-]/g, '') // إزالة الرموز الخاصة
        .replace(/\s+/g, '-') // استبدال المسافات بشرطات
        .replace(/--+/g, '-') // إزالة الشرطات المكررة
        .trim();
    }
  });

  return Category;
};
