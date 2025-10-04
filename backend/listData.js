const db = require('./models');

async function listData() {
  try {
    console.log('📋 عرض البيانات المدخلة...\n');
    
    // عرض المستخدمين
    console.log('👥 المستخدمون:');
    const users = await db.User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'createdAt']
    });
    console.table(users.map(u => u.toJSON()));
    
    // عرض الفئات
    console.log('\n🏷️ الفئات:');
    const categories = await db.Category.findAll({
      attributes: ['id', 'name', 'slug', 'isActive']
    });
    console.table(categories.map(c => c.toJSON()));
    
    // عرض المنتجات
    console.log('\n👕 المنتجات:');
    const products = await db.Product.findAll({
      attributes: ['id', 'name', 'price', 'category', 'color', 'stock', 'categoryId']
    });
    
    // الحصول على أسماء الفئات
    const categoryMap = {};
    categories.forEach(cat => {
      categoryMap[cat.id] = cat.name;
    });
    
    console.table(products.map(p => ({
      id: p.id,
      name: p.name,
      price: p.price,
      color: p.color,
      stock: p.stock,
      category: categoryMap[p.categoryId] || 'غير محدد'
    })));
    
    // عرض الطلبات
    console.log('\n🛒 الطلبات:');
    const orders = await db.Order.findAll({
      attributes: ['id', 'orderNumber', 'totalAmount', 'status', 'paymentStatus', 'createdAt', 'customerName', 'customerEmail', 'shippingCity', 'shippingArea'],
      include: [
        { 
          model: db.User, 
          as: 'user', 
          attributes: ['name', 'email'],
          required: false
        }
      ]
    });
    
    console.table(orders.map(o => ({
      الرقم: o.id,
      رقم_الطلب: o.orderNumber,
      الإجمالي: o.totalAmount,
      الحالة: o.status,
      حالة_الدفع: o.paymentStatus,
      العميل: o.customerName || o.user?.name || 'زائر',
      البريد: o.customerEmail,
      المدينة: o.shippingCity || 'غير محدد',
      المنطقة: o.shippingArea || 'غير محددة',
      التاريخ: new Date(o.createdAt).toLocaleString('ar-EG')
    })));
    
    console.log('\n✅ تم عرض البيانات بنجاح');
    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ في عرض البيانات:', error);
    process.exit(1);
  }
}

// تنفيذ الدالة
listData();
