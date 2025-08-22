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

  // ส่ง event สำหรับป๊อปแจ้งเตือนใน Admin Dashboard
  if (type === 'new-booking') {
    console.log('🔔 notificationUtils: ส่ง event การแจ้งเตือนใหม่!', { patientName, ward });
    window.dispatchEvent(new CustomEvent('new-booking-notification', {
      detail: { patientName, ward }
    }));
    console.log('🔔 notificationUtils: ส่ง event เสร็จแล้ว!');
  }

  // ส่ง event สำหรับป๊อปแจ้งเตือนใน User Dashboard
  if (type === 'booking-confirmed') {
    console.log('🔔 notificationUtils: ส่ง event ยืนยันการจอง!', { patientName, ward });
    window.dispatchEvent(new CustomEvent('booking-confirmed-notification', {
      detail: { patientName, ward }
    }));
    console.log('🔔 notificationUtils: ส่ง event ยืนยันการจองเสร็จแล้ว!');
  }
}

export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}
