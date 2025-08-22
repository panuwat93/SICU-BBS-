import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  Chip,
  Divider,
  Autocomplete
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import {
  Person as PersonIcon,
  LocalHospital as HospitalIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useBookingContext } from '../../contexts/BookingContext';

interface BookingFormData {
  patientName: string;
  hn: string;
  diagnosis: string;
  otherDiagnosis: string;
  diagnosisDetail: string;
  surgeryType: string;
  doctor: string;
  otherDoctor: string;
  moveDateTime: Date | null;
}

// รายการสาเหตุการจอง
const DIAGNOSIS_OPTIONS = [
  'Traumatic shock',
  'GI bleeding with shock',
  'urological emergency',
  'Neurogenic shock',
  'Anaphylactic shock',
  'Ruptured AAA (Abdominal Aortic Aneurysm)',
  'Postpartum Hemorrhage (PPH) with shock',
  'Eclampsia',
  'Septic shock',
  'Organ donor',
  'Multiple organ failure',
  'Post-major surgery',
  'อื่นๆ'
];

// รายชื่อแพทย์ทั้งหมด
const DOCTOR_OPTIONS = [
  'นพ.ชวลิต รุ่งนฤทัย',
  'นพ.รณชัย บุพพันเหรัญ',
  'นพ.กำพล เติมอัครถาวร',
  'พญ.มนลดา ตุลาชม',
  'นพ.สันติ เลิศวรรณวิทย์',
  'นพ.นิธิ ชาญปรีชากุล',
  'นพ.ทฤทธิ์ โล่เพชรัตน์',
  'พญ.ณิชมน นิมกาญจน์',
  'นพ.ธีรภัทร์ พุ่มพวง',
  'นพ.กัมปนาท หัสจินดา',
  'นพ.วราห์ เชี่ยวชาญเวชกุล',
  'นพ.ชัยวัฒน์ พิสุทธิ์ไพศาล',
  'นพ.นภันต์ บัวรับพร',
  'พญ.กุสุมา ตั้งอมตะกุล',
  'พญ.สินีนาฏ ธนภูริรัตน์',
  'นพ.วศิน สกลวิภาส',
  'ทพญ.นัยนา จรสุขัง',
  'พญ.ตรรกวรรณ โชคไชย',
  'ทพ.ประภากร จํานงประสาทพร',
  'ทพ.ณัฏฐ์ เอี่ยมสุภาษิต',
  'นพ.ปริญญา วิจิตรวรวงศ์',
  'พญ.เพ็ญนภา ลีลาภัทรี',
  'พญ.วิศา อเนกมุจลินท์',
  'พญ.พัชยาพรรณ ภูมิศิริวิไล',
  'นพ.ชินวัฒน์ ธรรมพาเลิศ',
  'นพ.สิทธิชัย วชิรธาราภาดร',
  'นพ.วีรศักดิ์ เดชานุวงษ์',
  'พญ.ณัฏฐาวรรณ์ วรรณตระกูล',
  'นพ.วีรวัฒน์ ฉัตรสุภางค์',
  'พญ.ณัฏฐา แสงสีทอง',
  'พญ.ศรุตยา โต๊ะถม',
  'นพ.อธิคม เบญจเวชไพศาล',
  'พญ.สมัชญา จิตรอุปถัมภ์',
  'อื่นๆ'
];

interface BookingFormProps {
  onSuccess?: () => void;
}

const BookingForm: React.FC<BookingFormProps> = ({ onSuccess }) => {
  const { user } = useAuth();
  const { createBooking } = useBookingContext();
  const [formData, setFormData] = useState<BookingFormData>({
    patientName: '',
    hn: '',
    diagnosis: '',
    otherDiagnosis: '',
    diagnosisDetail: '',
    surgeryType: '',
    doctor: '',
    otherDoctor: '',
    moveDateTime: null
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleInputChange = (field: keyof BookingFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleDateChange = (date: Date | null) => {
    setFormData(prev => ({
      ...prev,
      moveDateTime: date
    }));
  };

  // คำนวณวันที่ที่เลือกได้ (ไม่เกิน 3 วัน)
  const getMinDate = () => {
    const today = new Date();
    return today;
  };

  const getMaxDate = () => {
    const today = new Date();
    const maxDate = new Date(today);
    maxDate.setDate(today.getDate() + 3);
    return maxDate;
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError('');

    try {
      // เตรียมข้อมูลสำหรับการจอง
      const bookingData = {
        patientName: formData.patientName,
        hn: formData.hn,
        diagnosis: formData.diagnosis === 'อื่นๆ' ? formData.otherDiagnosis : formData.diagnosis,
        doctor: formData.doctor === 'อื่นๆ' ? formData.otherDoctor : formData.doctor,
        moveDateTime: formData.moveDateTime?.toISOString() || new Date().toISOString(),
        ward: user?.ward || 'ไม่ระบุ',
        reason: formData.diagnosis === 'Post-major surgery' ? formData.surgeryType : formData.diagnosis,
        userId: user?.uid || '',
        userName: user?.username || 'ไม่ระบุ',
        bedType: null,
        bedCard: null,
        bedAssignedAt: null,
        patientBedInAt: null,
        adminAcceptedAt: null,
        bedInHistory: []
      };

      console.log('Submitting booking data:', bookingData);
      
      // ส่งข้อมูลไปยังฐานข้อมูล
      const success = await createBooking(bookingData);
      
      if (success) {
        setSubmitSuccess(true);
        // Reset form after successful submission
        setFormData({
          patientName: '',
          hn: '',
          diagnosis: '',
          otherDiagnosis: '',
          diagnosisDetail: '',
          surgeryType: '',
          doctor: '',
          otherDoctor: '',
          moveDateTime: null
        });
        
        // เรียก callback onSuccess ถ้ามี
        if (onSuccess) {
          setTimeout(() => {
            onSuccess();
          }, 2000); // ปิดป๊อปอัพหลังจาก 2 วินาที
        }
      } else {
        setSubmitError('ไม่สามารถสร้างการจองได้ กรุณาลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Error submitting booking:', error);
      setSubmitError('เกิดข้อผิดพลาดในการส่งข้อมูล กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = () => {
    return (
      formData.patientName.trim() !== '' &&
      formData.hn.trim() !== '' &&
      formData.diagnosis.trim() !== '' &&
      (formData.diagnosis !== 'Post-major surgery' || formData.surgeryType.trim() !== '') &&
      (formData.diagnosis !== 'อื่นๆ' || (formData.otherDiagnosis.trim() !== '' && formData.diagnosisDetail.trim() !== '')) &&
      formData.doctor.trim() !== '' &&
      (formData.doctor !== 'อื่นๆ' || formData.otherDoctor.trim() !== '') &&
      formData.moveDateTime !== null
    );
  };

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 3, fontFamily: 'Kanit' }}>
        ℹ️ <strong>ข้อมูล:</strong> กรุณากรอกข้อมูลให้ครบถ้วนเพื่อการจองเตียงที่รวดเร็วและแม่นยำ
      </Alert>

      {submitSuccess && (
        <Alert severity="success" sx={{ mb: 3, fontFamily: 'Kanit' }}>
          ✅ <strong>สำเร็จ:</strong> การจองเตียงได้รับการบันทึกแล้ว ทีมงานจะติดต่อกลับภายใน 15 นาที
        </Alert>
      )}

      {submitError && (
        <Alert severity="error" sx={{ mb: 3, fontFamily: 'Kanit' }}>
          ❌ <strong>ข้อผิดพลาด:</strong> {submitError}
        </Alert>
      )}

      <Paper elevation={3} sx={{ p: 4 }}>
        <form onSubmit={handleSubmit}>
          {/* Patient Information Section */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 2, display: 'flex', alignItems: 'center' }}>
              <PersonIcon sx={{ mr: 1, color: '#1976d2' }} />
              ข้อมูลผู้ป่วย
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="ชื่อผู้ป่วย"
                  value={formData.patientName}
                  onChange={(e) => handleInputChange('patientName', e.target.value)}
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="HN (Hospital Number)"
                  value={formData.hn}
                  onChange={(e) => handleInputChange('hn', e.target.value)}
                  required
                  sx={{ fontFamily: 'Kanit' }}
                />
              </Grid>
                             <Grid item xs={12}>
                 <Autocomplete
                   options={DIAGNOSIS_OPTIONS}
                   value={formData.diagnosis}
                   onChange={(event, newValue) => handleInputChange('diagnosis', newValue || '')}
                   renderInput={(params) => (
                     <TextField
                       {...params}
                       label="สาเหตุการจอง *"
                       required
                       sx={{ fontFamily: 'Kanit' }}
                     />
                   )}
                   sx={{ fontFamily: 'Kanit' }}
                   freeSolo
                   autoComplete
                   autoHighlight
                   filterOptions={(options, { inputValue }) => {
                     if (!inputValue) return options;
                     return options.filter(option =>
                       option.toLowerCase().includes(inputValue.toLowerCase())
                     );
                   }}
                 />
               </Grid>
               
                               {/* ช่องการผ่าตัด - แสดงเมื่อเลือก Post-major surgery */}
                {formData.diagnosis === 'Post-major surgery' && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="การผ่าตัด"
                      value={formData.surgeryType}
                      onChange={(e) => handleInputChange('surgeryType', e.target.value)}
                      required
                      multiline
                      rows={2}
                      placeholder="ระบุประเภทการผ่าตัด เช่น การผ่าตัดหัวใจ, การผ่าตัดสมอง, การผ่าตัดช่องท้อง"
                      sx={{ fontFamily: 'Kanit' }}
                    />
                  </Grid>
                )}
                
                {/* ช่องเพิ่มเติมเมื่อเลือก อื่นๆ */}
                {formData.diagnosis === 'อื่นๆ' && (
                  <>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="การวินิจฉัย"
                        value={formData.diagnosisDetail}
                        onChange={(e) => handleInputChange('diagnosisDetail', e.target.value)}
                        required
                        multiline
                        rows={2}
                        placeholder="ระบุการวินิจฉัยของผู้ป่วย"
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="สาเหตุการจองเพิ่มเติม"
                        value={formData.otherDiagnosis}
                        onChange={(e) => handleInputChange('otherDiagnosis', e.target.value)}
                        required
                        multiline
                        rows={2}
                        placeholder="ระบุสาเหตุการจองที่ไม่ได้อยู่ในรายการ"
                        sx={{ fontFamily: 'Kanit' }}
                      />
                    </Grid>
                  </>
                )}
            </Grid>
          </Box>

          {/* Medical Information Section */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" sx={{ fontFamily: 'Kanit', fontWeight: 'bold', mb: 2, display: 'flex', alignItems: 'center' }}>
              <HospitalIcon sx={{ mr: 1, color: '#4caf50' }} />
              ข้อมูลทางการแพทย์
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            <Grid container spacing={3}>
                             <Grid item xs={12} md={6}>
                 <Autocomplete
                   options={DOCTOR_OPTIONS}
                   value={formData.doctor}
                   onChange={(event, newValue) => handleInputChange('doctor', newValue || '')}
                   renderInput={(params) => (
                     <TextField
                       {...params}
                       label="แพทย์ผู้รักษา *"
                       required
                       sx={{ fontFamily: 'Kanit' }}
                     />
                   )}
                   sx={{ fontFamily: 'Kanit' }}
                   freeSolo
                   autoComplete
                   autoHighlight
                   filterOptions={(options, { inputValue }) => {
                     if (!inputValue) return options;
                     return options.filter(option =>
                       option.toLowerCase().includes(inputValue.toLowerCase())
                     );
                   }}
                 />
               </Grid>
               
               {/* ช่องชื่อแพทย์เพิ่มเติม - แสดงเมื่อเลือก อื่นๆ */}
               {formData.doctor === 'อื่นๆ' && (
                 <Grid item xs={12} md={6}>
                   <TextField
                     fullWidth
                     label="ชื่อแพทย์เพิ่มเติม"
                     value={formData.otherDoctor}
                     onChange={(e) => handleInputChange('otherDoctor', e.target.value)}
                     required
                     placeholder="ระบุชื่อแพทย์ที่ไม่ได้อยู่ในรายการ"
                     sx={{ fontFamily: 'Kanit' }}
                   />
                 </Grid>
               )}
               <Grid item xs={12} md={6}>
                 <TextField
                   fullWidth
                   label="วอร์ดปัจจุบัน"
                   value={user?.ward || 'ไม่ระบุ'}
                   disabled
                   sx={{ fontFamily: 'Kanit' }}
                 />
               </Grid>
               <Grid item xs={12} md={6}>
                 <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                   <DatePicker
                     label="วันที่ต้องการเตียง *"
                     value={formData.moveDateTime}
                     onChange={handleDateChange}
                     minDate={getMinDate()}
                     maxDate={getMaxDate()}
                     slotProps={{
                       textField: {
                         fullWidth: true,
                         required: true,
                         sx: { fontFamily: 'Kanit' },
                         helperText: `เลือกได้ไม่เกิน ${getMaxDate().toLocaleDateString('th-TH')}`
                       }
                     }}
                   />
                 </LocalizationProvider>
               </Grid>

            </Grid>
          </Box>

          

          

          {/* Submit Button */}
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={!isFormValid() || isSubmitting}
              sx={{
                fontFamily: 'Kanit',
                fontWeight: 'bold',
                fontSize: '1.1rem',
                px: 4,
                py: 1.5,
                minWidth: 200
              }}
            >
              {isSubmitting ? 'กำลังส่งข้อมูล...' : '📝 ส่งคำขอจองเตียง'}
            </Button>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};

export default BookingForm;
