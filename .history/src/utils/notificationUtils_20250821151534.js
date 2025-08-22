export function showNotification(type, patientName, ward) {
  // แจ้งเตือนผ่านระบบ OS
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('🏥 การจองใหม่', {
      body: `ผู้ป่วย: ${patientName} จาก ${ward}`,
      icon: '/logo512.png'
    });
  }
  
  // เล่นไฟล์เสียงเฉพาะการจองใหม่ (Admin ได้ยิน)
  if (type === 'new-booking') {
    const soundFile = '/มีการจองใหม่.mp3';
    const audio = new Audio(soundFile);
    audio.volume = 0.7;
    audio.play();
  }

  // ส่งข้อมูลผ่าน localStorage สำหรับป๊อปแจ้งเตือนใน Admin Dashboard
  if (type === 'new-booking') {
    console.log('🔔 notificationUtils: ส่งข้อมูลการแจ้งเตือนใหม่!', { patientName, ward });
    const notificationData = {
      type: 'new-booking',
      patientName,
      ward,
      timestamp: Date.now()
    };
    localStorage.setItem('admin-notification', JSON.stringify(notificationData));
    console.log('🔔 notificationUtils: ส่งข้อมูลเสร็จแล้ว!');
  }
}

// ฟังก์ชันใหม่สำหรับแจ้งเตือน User เมื่อ Admin ยืนยันการจอง
export function notifyUserBookingConfirmed(patientName, ward) {
  console.log('🔔 notificationUtils: แจ้งเตือน User ยืนยันการจอง!', { patientName, ward });
  
  // ส่งข้อมูลผ่าน localStorage สำหรับป๊อปอัพ
  const notificationData = {
    type: 'booking-confirmed',
    patientName,
    ward,
    timestamp: Date.now()
  };
  localStorage.setItem('user-notification', JSON.stringify(notificationData));
  
  console.log('🔔 notificationUtils: แจ้งเตือน User เสร็จแล้ว!');
}

export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}
