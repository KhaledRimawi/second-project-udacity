# Quick Reference - الدليل السريع

## التغييرات الرئيسية في الكود

### 1. Models (النماذج)

#### User Model
```typescript
// ميزات جديدة
await userModel.existsByFirstName(firstName);  // التحقق من وجود المستخدم

// معالجة أخطاء محسنة
try {
  const user = await userModel.getById(id);
} catch (error) {
  // رسالة خطأ واضحة: "Failed to fetch user by ID 5: ..."
}
```

#### Product Model
```typescript
// ميزات جديدة
await productModel.update(id, { price: 299 });           // تحديث جزئي
await productModel.delete(id);                            // حذف منتج
await productModel.getCategories();                       // جلب الفئات
await productModel.searchByName("phone");                 // البحث
```

#### Order Model
```typescript
// Transaction support
await orderModel.addProduct(orderId, productId, quantity);  // مع معالجة آمنة

// ميزات جديدة
await orderModel.delete(orderId);                           // حذف طلب
await orderModel.getAllOrdersByUser(userId);                // جميع الطلبات
```

---

### 2. Controllers (المتحكمات)

#### تحسينات عامة
```typescript
// قبل
async create(req: Request, res: Response) {
  const user = await this.userModel.create(req.body);
  res.status(201).json(user);
}

// بعد
async create(req: Request, res: Response): Promise<void> {
  // التحقق من البيانات
  if (!firstName || !lastName || !password) {
    res.status(400).json({ message: "Missing required fields" });
    return;
  }
  
  // منع التكرار
  const exists = await this.userModel.existsByFirstName(firstName);
  if (exists) {
    res.status(409).json({ message: "User already exists" });
    return;
  }
  
  const user = await this.userModel.create(req.body);
  res.status(201).json(user);
}
```

---

### 3. Database Configuration

#### ميزات جديدة
```typescript
import { connectDB, closeDB, checkDBHealth } from "./config/database";

// الاتصال
await connectDB();

// فحص الصحة
const isHealthy = await checkDBHealth();

// الإغلاق الآمن
await closeDB();
```

#### إعدادات Pool محسنة
```typescript
{
  max: 20,                        // حد الاتصالات
  idleTimeoutMillis: 30000,       // إغلاق الخاملة
  connectionTimeoutMillis: 2000,  // مهلة الاتصال
  ssl: { rejectUnauthorized: false }  // SSL في الإنتاج
}
```

---

### 4. Server

#### Graceful Shutdown
```typescript
// معالجة تلقائية عند إيقاف السيرفر
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
```

#### Endpoints جديدة
```http
GET /health
Response: { status: "healthy", timestamp: "...", environment: "..." }

GET /
Response: { message: "...", version: "1.0.0", endpoints: {...} }
```

---

## معالجة الأخطاء

### Before (قبل)
```typescript
catch (error) {
  res.status(500).json({ message: "Internal Error" });
}
```

### After (بعد)
```typescript
catch (error) {
  if (error instanceof ValidationError) {
    res.status(400).json({ message: error.message });
    return;
  }
  
  if (error instanceof Error && error.message.includes("not found")) {
    res.status(404).json({ message: error.message });
    return;
  }
  
  console.error("Error creating user:", error);
  res.status(500).json({ message: "Internal server error" });
}
```

---

## Validation (التحقق)

### User Controller
```typescript
// تسجيل مستخدم جديد
{
  "firstName": "required",
  "lastName": "required",
  "password": "required"
}

// يتم التحقق من:
- وجود جميع الحقول المطلوبة
- عدم وجود مستخدم بنفس الاسم
```

### Product Controller
```typescript
// إنشاء منتج
{
  "name": "required",
  "price": "required (positive number)",
  "category": "optional"
}

// يتم التحقق من:
- وجود الاسم والسعر
- السعر رقم موجب
```

### Order Controller
```typescript
// إضافة منتج للطلب
{
  "product_id": "required (positive number)",
  "quantity": "required (positive number)"
}

// يتم التحقق من:
- وجود الحقول المطلوبة
- القيم أرقام موجبة
- وجود الطلب والمنتج
- الطلب نشط (active)
```

---

## HTTP Status Codes

### المستخدمة الآن
```
200 OK                  - نجاح العملية
201 Created             - تم الإنشاء
400 Bad Request         - بيانات خاطئة
401 Unauthorized        - غير مصرح
404 Not Found           - غير موجود
409 Conflict            - تعارض (مستخدم موجود)
500 Internal Error      - خطأ في السيرفر
```

---

## Environment Variables

### متطلبات جديدة (اختيارية)
```env
# SSL للإنتاج
DB_SSL=true

# حد الاتصالات
DB_MAX_CONNECTIONS=20
```

---

## Testing

### لا تغيير في الاختبارات
```bash
npm test
```

جميع الاختبارات الحالية تعمل بدون تغيير!

---

## Migration

### لا حاجة لتغييرات قاعدة البيانات
```bash
# كل شيء يعمل كما هو
npm run migrate:up
npm run migrate:test
```

---

## الأوامر

### Development
```bash
npm run dev          # تشغيل في وضع التطوير
npm run watch        # تشغيل مع المراقبة
npm run build        # بناء المشروع
npm start            # تشغيل الإنتاج
```

### Testing
```bash
npm test             # تشغيل الاختبارات
npm run pretest      # تحضير قاعدة بيانات الاختبار
```

### Database
```bash
npm run migrate:up       # تطبيق التحديثات
npm run migrate:down     # التراجع
npm run migrate:create   # إنشاء migration جديد
npm run migrate:test     # تحديث قاعدة بيانات الاختبار
```

---

## نصائح للتطوير

### 1. معالجة الأخطاء
```typescript
// استخدم دائماً try-catch
try {
  await model.someMethod();
} catch (error) {
  // معالجة مناسبة
}
```

### 2. التحقق من البيانات
```typescript
// تحقق دائماً من المدخلات
if (!requiredField) {
  res.status(400).json({ message: "Field required" });
  return;
}
```

### 3. Response Types
```typescript
// استخدم Promise<void> للـ Controllers
async create(req: Request, res: Response): Promise<void> {
  // ...
}
```

### 4. Transactions
```typescript
// استخدم transactions للعمليات المعقدة
const client = await pool.connect();
try {
  await client.query('BEGIN');
  // operations
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
}
```

---

## الملخص

✅ **كل شيء يعمل كما كان**
✅ **تحسينات كبيرة في الجودة**
✅ **كود أكثر أماناً**
✅ **سهولة في الصيانة**
✅ **توثيق شامل**

🚀 **جاهز للاستخدام في الإنتاج!**
