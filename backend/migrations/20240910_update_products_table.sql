-- تحويل جدول المنتجات الحالي إلى نسخة احتياطية
ALTER TABLE Products RENAME TO Products_old;

-- إنشاء الجدول الجديد مع الحقول المحدثة
CREATE TABLE IF NOT EXISTS Products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
  seasons TEXT NOT NULL DEFAULT '["summer"]',
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  mainImage VARCHAR(255) NOT NULL,
  backImage VARCHAR(255),
  sideImage VARCHAR(255),
  materialImage VARCHAR(255),
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deletedAt DATETIME
);

-- نسخ البيانات القديمة إلى الجدول الجديد
-- ملاحظة: سيتم نسخ الحقول المتوافقة فقط
INSERT INTO Products (
  id, 
  name, 
  description, 
  price, 
  stock,
  mainImage,
  backImage,
  sideImage,
  createdAt,
  updatedAt
) 
SELECT 
  id, 
  name, 
  description, 
  price, 
  stock,
  frontImage,
  backImage,
  sideImage,
  createdAt,
  updatedAt
FROM Products_old;

-- حذف النسخة الاحتياطية القديمة
-- DROP TABLE Products_old;

-- تعليق أمر الحذف أعلاه مؤقتاً للتحقق من البيانات
-- بعد التأكد من صحة البيانات، يمكن إزالة التعليق عن السطر السابق

-- إنشاء الفهارس لتحسين الأداء
CREATE INDEX IF NOT EXISTS idx_products_name ON Products(name);
CREATE INDEX IF NOT EXISTS idx_products_stock ON Products(stock);

-- إضافة عمود الحالة الافتراضي
ALTER TABLE Products ADD COLUMN status VARCHAR(50) GENERATED ALWAYS AS (CASE WHEN stock > 0 THEN 'متوفر' ELSE 'غير متوفر' END) VIRTUAL;
