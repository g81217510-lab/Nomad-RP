## 1. تصميم البنية
```mermaid
flowchart LR
    A["واجهة React"] --> B["حالة التطبيق والسياق"]
    B --> C["Firebase Authentication"]
    B --> D["Firebase Realtime Database"]
    B --> E["إعدادات اللغة"]
    B --> F["طبقة الصلاحيات والرتب"]
    C --> G["تسجيل دخول بالإيميل"]
    C --> H["ربط دسكورد الجاهز للتفعيل"]
    C --> I["ربط ستيم الجاهز للتفعيل"]
    D --> J["بيانات الإداريين"]
    D --> K["الرتب والتاقات"]
    D --> L["إحصائيات أسبوعية وشهرية وإجمالية"]
```

## 2. وصف التقنية
- الواجهة الأمامية: React 18 + TypeScript + Vite
- التنسيق: Tailwind CSS 3 مع متغيرات تصميم مخصصة للثيم الأسود والبيج
- إدارة البيانات المحلية: React Context + hooks مخصصة
- التوجيه: React Router
- المصادقة: Firebase Authentication
- قاعدة البيانات: Firebase Realtime Database على الرابط المقدم
- النوافذ والحركات: مكونات React مع حركات CSS خفيفة
- التهيئة: مشروع Vite جديد

## 3. تعريف المسارات
| المسار | الغرض |
|-------|-------|
| / | الصفحة الرئيسية مع الفيديو والشريط العلوي |
| /table | صفحة جدول الإداريين |
| /profile | صفحة الملف الشخصي للمستخدم المسجل |
| /admin | لوحة التحكم الداخلية |

## 4. تعريف الواجهات البرمجية
### 4.1 أنواع البيانات
```ts
type Locale = "ar" | "en";
type ProviderType = "email" | "discord" | "steam";
type WarningLevel = 0 | 1 | 2 | 3;

interface PermissionMap {
  viewTable: boolean;
  viewProfiles: boolean;
  accessAdminPanel: boolean;
  editMembers: boolean;
  editRanks: boolean;
  editTags: boolean;
  editMetrics: boolean;
}

interface RankRecord {
  id: string;
  name: string;
  color: string;
  permissions: PermissionMap;
  order: number;
}

interface TagRecord {
  id: string;
  label: string;
  color: string;
}

interface PeriodStats {
  points: number;
  tickets: number;
  hours: number;
}

interface StaffRecord {
  id: string;
  name: string;
  avatarUrl: string;
  provider: ProviderType;
  providerIcon: string;
  email?: string;
  rankId: string;
  tagIds: string[];
  warningLevel: WarningLevel;
  lastPromotionAt?: string;
  lastWarningAt?: string;
  weekly: PeriodStats;
  monthly: PeriodStats;
  total: PeriodStats;
}
```

### 4.2 طبقة الخدمات في الواجهة
| الخدمة | الوظيفة |
|--------|---------|
| `authService` | تسجيل الدخول، إنشاء الحساب، حفظ المنصة المستخدمة، وتحديث الجلسة |
| `staffService` | قراءة الإداريين، تعديلهم، وإنشاء سجلات جديدة |
| `rankService` | إدارة الرتب وألوانها وصلاحياتها |
| `tagService` | إدارة التاقات وإسنادها للأعضاء |
| `settingsService` | اللغة العامة، الفيديو الافتتاحي، وبعض إعدادات الواجهة |

## 5. بنية البيانات
### 5.1 نموذج الكيانات
```mermaid
erDiagram
    USERS ||--o{ STAFF_MEMBERS : "يرتبط"
    RANKS ||--o{ STAFF_MEMBERS : "يحتوي"
    TAGS }o--o{ STAFF_MEMBERS : "يسند"

    USERS {
        string uid
        string name
        string avatarUrl
        string provider
        string rankId
    }

    STAFF_MEMBERS {
        string id
        string name
        string email
        string avatarUrl
        string rankId
        number warningLevel
        string lastPromotionAt
        string lastWarningAt
    }

    RANKS {
        string id
        string name
        string color
        number order
    }

    TAGS {
        string id
        string label
        string color
    }
```

### 5.2 هيكل قاعدة البيانات المقترح
```json
{
  "settings": {
    "defaultLocale": "en",
    "heroVideoUrl": "string"
  },
  "ranks": {
    "{rankId}": {
      "name": "string",
      "color": "string",
      "order": 1,
      "permissions": {
        "viewTable": true,
        "viewProfiles": true,
        "accessAdminPanel": false,
        "editMembers": false,
        "editRanks": false,
        "editTags": false,
        "editMetrics": false
      }
    }
  },
  "tags": {
    "{tagId}": {
      "label": "string",
      "color": "string"
    }
  },
  "staff": {
    "{staffId}": {
      "name": "string",
      "avatarUrl": "string",
      "provider": "email",
      "providerIcon": "string",
      "email": "string",
      "rankId": "string",
      "tagIds": {
        "{tagId}": true
      },
      "warningLevel": 2,
      "lastPromotionAt": "2026-06-01",
      "lastWarningAt": "2026-05-18",
      "weekly": {
        "points": 40,
        "tickets": 12,
        "hours": 18
      },
      "monthly": {
        "points": 160,
        "tickets": 47,
        "hours": 74
      },
      "total": {
        "points": 980,
        "tickets": 326,
        "hours": 540
      }
    }
  },
  "users": {
    "{uid}": {
      "name": "string",
      "avatarUrl": "string",
      "provider": "email",
      "staffId": "string",
      "role": "owner"
    }
  }
}
```

## 6. اعتبارات التنفيذ
- اللغة الافتراضية إنجليزية مع تبديل مباشر إلى العربية من الشريط العلوي.
- فيديو البداية سيستخدم ملفًا محليًا افتراضيًا داخل المشروع مع إمكانية تغييره لاحقًا.
- تسجيل الدخول بالإيميل ينفذ فعليًا عبر Firebase.
- أزرار دسكورد وستيم ستجهز بهيكل واجهة وتدفق تكامل؛ تفعيلهما الكامل يحتاج مفاتيح OAuth أو إعدادات التكامل النهائية.
- نظام الصلاحيات يعتمد على الرتبة ويمكن تعديله من لوحة التحكم بدون تعديل الكود.
- يتم إظهار صفحة الجدول ولوحة التحكم بناءً على حالة الجلسة وصلاحيات المستخدم.
