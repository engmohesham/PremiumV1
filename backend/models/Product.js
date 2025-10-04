const { DataTypes, Op } = require('sequelize');
const slugify = require('slugify');
const { formatCurrency } = require('../../utils/helpers');

module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define('Product', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notNull: { msg: 'اسم المنتج مطلوب' },
        notEmpty: { msg: 'اسم المنتج لا يمكن أن يكون فارغاً' },
        len: {
          args: [3, 255],
          msg: 'يجب أن يكون اسم المنتج بين 3 و 255 حرفاً'
        }
      },
      set(value) {
        this.setDataValue('name', value ? value.trim() : null);
      }
    },
    slug: {
      type: DataTypes.STRING(300),
      unique: {
        args: true,
        msg: 'الرابط موجود مسبقاً',
        name: 'slug'
      },
      set(value) {
        if (value) {
          this.setDataValue('slug', value.toLowerCase().replace(/[^\w\u0600-\u06FF\-]+/g, '-'));
        }
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      set(value) {
        this.setDataValue('description', value ? value.trim() : null);
      }
    },
    shortDescription: {
      type: DataTypes.STRING(500),
      field: 'short_description',
      allowNull: true,
      set(value) {
        this.setDataValue('shortDescription', value ? value.trim() : null);
      }
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isDecimal: { msg: 'يجب أن يكون السعر رقماً عشرياً' },
        min: {
          args: [0],
          msg: 'يجب أن يكون السعر أكبر من أو يساوي الصفر'
        }
      },
      get() {
        const value = this.getDataValue('price');
        return value ? parseFloat(value) : null;
      }
    },
    compareAtPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      field: 'compare_at_price',
      validate: {
        isDecimal: { msg: 'يجب أن يكون السعر الأصلي رقماً عشرياً' },
        min: {
          args: [0],
          msg: 'يجب أن يكون السعر الأصلي أكبر من أو يساوي الصفر'
        },
        isGreaterThanPrice(value) {
          if (value && parseFloat(value) <= parseFloat(this.price)) {
            throw new Error('يجب أن يكون السعر الأصلي أكبر من سعر البيع');
          }
        }
      },
      get() {
        const value = this.getDataValue('compareAtPrice');
        return value ? parseFloat(value) : null;
      }
    },
    costPerItem: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      field: 'cost_per_item',
      validate: {
        isDecimal: { msg: 'يجب أن تكون التكلفة رقماً عشرياً' },
        min: {
          args: [0],
          msg: 'يجب أن تكون التكلفة أكبر من أو تساوي الصفر'
        }
      },
      get() {
        const value = this.getDataValue('costPerItem');
        return value ? parseFloat(value) : null;
      }
    },
    sku: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: {
        args: true,
        msg: 'رمز SKU موجود مسبقاً',
        name: 'sku'
      },
      set(value) {
        this.setDataValue('sku', value ? value.toUpperCase().trim() : null);
      }
    },
    barcode: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: {
        args: true,
        msg: 'الباركود موجود مسبقاً',
        name: 'barcode'
      },
      set(value) {
        this.setDataValue('barcode', value ? value.trim() : null);
      }
    },
    trackQuantity: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'track_quantity'
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        isInt: { msg: 'يجب أن تكون الكمية رقماً صحيحاً' },
        min: {
          args: [0],
          msg: 'لا يمكن أن تكون الكمية أقل من الصفر'
        }
      }
    },
    weight: {
      type: DataTypes.FLOAT,
      allowNull: true,
      validate: {
        isFloat: { msg: 'يجب أن يكون الوزن رقماً' },
        min: {
          args: [0],
          msg: 'لا يمكن أن يكون الوزن أقل من الصفر'
        }
      }
    },
    weightUnit: {
      type: DataTypes.ENUM('g', 'kg', 'lb', 'oz'),
      defaultValue: 'g',
      field: 'weight_unit',
      validate: {
        isIn: {
          args: [['g', 'kg', 'lb', 'oz']],
          msg: 'وحدة الوزن غير صالحة'
        }
      }
    },
    status: {
      type: DataTypes.ENUM('draft', 'active', 'archived', 'out_of_stock'),
      defaultValue: 'draft',
      validate: {
        isIn: {
          args: [['draft', 'active', 'archived', 'out_of_stock']],
          msg: 'حالة المنتج غير صالحة'
        }
      }
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_featured'
    },
    isBestSeller: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_best_seller'
    },
    isNewArrival: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_new_arrival'
    },
    isBackInStock: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_back_in_stock'
    },
    isOnSale: {
      type: DataTypes.VIRTUAL,
      get() {
        return this.compareAtPrice && this.compareAtPrice > this.price;
      }
    },
    discountPercentage: {
      type: DataTypes.VIRTUAL,
      get() {
        if (this.compareAtPrice && this.compareAtPrice > 0 && this.price < this.compareAtPrice) {
          return Math.round(((this.compareAtPrice - this.price) / this.compareAtPrice) * 100);
        }
        return 0;
      }
    },
    availability: {
      type: DataTypes.VIRTUAL,
      get() {
        if (this.status === 'archived') return 'unavailable';
        if (!this.trackQuantity) return 'in_stock';
        return this.quantity > 0 ? 'in_stock' : 'out_of_stock';
      }
    },
    images: {
      type: DataTypes.JSON,
      defaultValue: []
    },
    tags: {
      type: DataTypes.JSON,
      defaultValue: '[]'
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {}
    },
    seasons: {
      type: DataTypes.JSON,
      defaultValue: []
    },
    seoTitle: {
      type: DataTypes.STRING(100),
      field: 'seo_title',
      allowNull: true
    },
    seoDescription: {
      type: DataTypes.STRING(300),
      field: 'seo_description',
      allowNull: true
    },
    seoKeywords: {
      type: DataTypes.JSON,
      defaultValue: '[]'
    },
    viewCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'view_count'
    },
    soldCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'sold_count'
    },
    ratingAverage: {
      type: DataTypes.FLOAT,
      defaultValue: 0,
      field: 'rating_average',
      validate: {
        min: 0,
        max: 5
      }
    },
    ratingCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'rating_count'
    },
    publishedAt: {
      type: DataTypes.DATE,
      field: 'published_at',
      allowNull: true
    },
    deletedAt: {
      type: DataTypes.DATE,
      field: 'deleted_at',
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Product',
    tableName: 'products',
    timestamps: true,
    paranoid: true, // Enable soft deletes
    // defaultScope: {  // Temporarily disabled to fix 'track_quantity' error
    //   where: {
    //     status: 'active',
    //     [Op.or]: [
    //       { trackQuantity: false },
    //       { 
    //         quantity: { [Op.gt]: 0 },
    //         trackQuantity: true
    //       }
    //     ]
    //   }
    // },
    scopes: {
      all: {},
      deleted: {
        where: {
          deletedAt: { [Op.not]: null }
        },
        paranoid: false
      },
      withInactive: {
        where: {}
      },
      featured: {
        where: { isFeatured: true }
      },
      bestSellers: {
        where: { isBestSeller: true },
        order: [['soldCount', 'DESC']]
      },
      newArrivals: {
        where: { isNewArrival: true },
        order: [['createdAt', 'DESC']],
        limit: 20
      },
      onSale: {
        where: {
          compareAtPrice: { [Op.gt]: 0 },
          price: { [Op.lt]: sequelize.col('compareAtPrice') }
        },
        order: [['discountPercentage', 'DESC']]
      },
      outOfStock: {
        where: {
          trackQuantity: true,
          quantity: { [Op.lte]: 0 }
        }
      },
      withAll: {
        include: [
          { model: sequelize.models.Category, as: 'categories' },
          { model: sequelize.models.OrderItem, as: 'orderItems' },
          { model: sequelize.models.Favorite, as: 'favorites' },
          { model: sequelize.models.ProductAttribute, as: 'attributes' }
        ]
      }
    },
    hooks: {
      beforeCreate: async (product) => {
        // Generate slug from name if not provided
        if (product.name && !product.slug) {
          product.slug = slugify(product.name, {
            lower: true,
            remove: /[*+~.()\"'!:@]/g,
            locale: 'ar',
            trim: true
          });
        }
        
        // Set publishedAt if status is active and publishedAt is not set
        if (product.status === 'active' && !product.publishedAt) {
          product.publishedAt = new Date();
        }
      },
      beforeUpdate: async (product) => {
        // Update publishedAt when status changes to active
        if (product.changed('status') && product.status === 'active' && !product.publishedAt) {
          product.publishedAt = new Date();
        }
        
        // Update isNewArrival based on creation date
        if (product.isNewArrival) {
          const daysSinceCreation = Math.ceil((new Date() - product.createdAt) / (1000 * 60 * 60 * 24));
          if (daysSinceCreation > 30) { // Considered new for 30 days
            product.isNewArrival = false;
          }
        }
        
        // Update isBackInStock if quantity changes from 0 to > 0
        if (product.changed('quantity') && product.quantity > 0 && product._previousDataValues.quantity <= 0) {
          product.isBackInStock = true;
        }
      }
    }
  });

  // Instance Methods
  Product.prototype.incrementViewCount = async function() {
    return await this.increment('viewCount', { by: 1 });
  };

  Product.prototype.updateRating = async function() {
    const reviews = await this.getReviews({
      attributes: [[sequelize.fn('AVG', sequelize.col('rating')), 'avgRating'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      raw: true
    });
    
    const avgRating = parseFloat(reviews[0].avgRating) || 0;
    const ratingCount = parseInt(reviews[0].count) || 0;
    
    await this.update({
      ratingAverage: avgRating,
      ratingCount: ratingCount
    });
    
    return { ratingAverage: avgRating, ratingCount };
  };

  Product.prototype.isInStock = function(quantity = 1) {
    if (!this.trackQuantity) return true;
    return this.quantity >= quantity;
  };

  Product.prototype.getPriceAfterDiscount = function() {
    return this.isOnSale ? this.price : null;
  };

  // Class Methods
  Product.findBySlug = async function(slug) {
    return await this.findOne({ where: { slug } });
  };

  Product.getFeaturedProducts = async function(limit = 10) {
    return await this.scope('featured').findAll({ limit });
  };

  Product.getNewArrivals = async function(limit = 10) {
    return await this.scope('newArrivals').findAll({ limit });
  };

  Product.getBestSellers = async function(limit = 10) {
    return await this.scope('bestSellers').findAll({ limit });
  };

  Product.getOnSale = async function(limit = 10) {
    return await this.scope('onSale').findAll({ limit });
  };

  // العلاقات
  Product.associate = (models) => {
    // سيتم إضافة العلاقات هنا لاحقًا
  };

  return Product;
};
