# �� ICU Booking System

ระบบจัดการเตียงผู้ป่วยหนัก (ICU) แบบ Real-time พร้อมระบบการแจ้งเตือนอัตโนมัติ

## ✨ Features

### 🔔 Real-time Notification System
- **การแจ้งเตือนทันที** เมื่อมีการจองใหม่
- **เสียงแจ้งเตือน** ตามประเภทการแจ้งเตือน
- **Popup แสดงรายละเอียด** ที่สวยงามและอ่านง่าย
- **3 ประเภทการแจ้งเตือน**:
  - 🆕 **การจองใหม่** → แจ้งเตือนแอดมิน
  - ✅ **ยืนยันการจอง** → แจ้งเตือน User
  - 🛏️ **มอบเตียง** → แจ้งเตือน User (เสียงต่างกันตามประเภทเตียง)

### 👥 User Features
- จองเตียง ICU แบบ Real-time
- ดูสถานะการจอง
- รับการแจ้งเตือนทันที
- ประวัติการจอง

### 👨‍⚕️ Admin Features
- จัดการเตียง ICU
- ยืนยัน/ปฏิเสธการจอง
- มอบเตียงให้ผู้ป่วย
- จัดการการจองเร่งด่วน
- รับการแจ้งเตือนทันทีเมื่อมีการจองใหม่

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- npm หรือ yarn
- Firebase project

### Installation

```bash
# Clone repository
git clone <your-repo-url>
cd icu-booking-system

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Configure Firebase
# Update .env with your Firebase config

# Start development server
npm start
```

### Environment Variables

```env
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_FIREBASE_DATABASE_URL=your_database_url
```

## 🚀 Deployment

### Option 1: Firebase Hosting (Recommended)

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase project
firebase init hosting

# Build and deploy
npm run build
firebase deploy
```

### Option 2: Netlify

```bash
# Build project
npm run build

# Deploy to Netlify
netlify deploy --prod --dir=build
```

### Option 3: Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### Option 4: GitHub Pages

```bash
# Add to package.json
"homepage": "https://yourusername.github.io/your-repo-name"

# Install gh-pages
npm install --save-dev gh-pages

# Add scripts
"predeploy": "npm run build",
"deploy": "gh-pages -d build"

# Deploy
npm run deploy
```

## 🔧 Build Commands

```bash
# Development
npm start

# Production build
npm run build

# Test build
npm run test

# Deploy script
chmod +x deploy.sh
./deploy.sh
```

## 📁 Project Structure

```
src/
├── components/          # React components
│   ├── Admin/          # Admin components
│   ├── User/           # User components
│   └── Common/         # Shared components
├── contexts/            # React contexts
├── firebase/            # Firebase services
├── types/               # TypeScript types
└── utils/               # Utility functions
```

## 🔔 Notification System

### How it works
1. **Firebase Realtime Database** สำหรับการแจ้งเตือน
2. **React Context** สำหรับ state management
3. **Audio API** สำหรับเสียงแจ้งเตือน
4. **Real-time listeners** สำหรับการอัปเดตทันที

### Sound Files
- `มีการจองใหม่.mp3` - การจองใหม่
- `ยืนยันการจอง.mp3` - ยืนยันการจอง
- `ได้เตียงหนึ่ง.mp3` - มอบเตียง SICU1
- `ได้เตียงสอง.mp3` - มอบเตียง SICU2

## 🛠️ Customization

### Theme
- ใช้ Material-UI theme
- Font: Kanit (ภาษาไทย)
- สีที่เหมาะสมกับโรงพยาบาล

### Styling
- Responsive design
- Mobile-friendly
- Accessibility support

## 🔒 Security

- Firebase Authentication
- Role-based access control
- Secure database rules
- Environment variables protection

## 📱 Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 🚨 Troubleshooting

### Common Issues

1. **การแจ้งเตือนไม่แสดง**
   - ตรวจสอบ Firebase Realtime Database rules
   - ตรวจสอบ Console errors

2. **เสียงไม่เล่น**
   - ตรวจสอบไฟล์เสียงใน public folder
   - ตรวจสอบ Browser autoplay policy

3. **Build errors**
   - ลบ node_modules และ package-lock.json
   - รัน `npm install` ใหม่

## 📞 Support

หากมีปัญหาหรือต้องการความช่วยเหลือ:
- 📧 Email: your-email@example.com
- 🐛 Issues: GitHub Issues
- 📖 Documentation: Wiki

## 📄 License

MIT License - ดูรายละเอียดใน [LICENSE](LICENSE) file

## 🙏 Acknowledgments

- Firebase team สำหรับ backend services
- Material-UI team สำหรับ UI components
- React team สำหรับ frontend framework

---

**Made with ❤️ for better healthcare management**
