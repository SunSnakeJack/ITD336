# บันทึกรีดีไซน์ (อ่านก่อนแก้โค้ดส่วนประวัติ/คำขอเบิกกุญแจ)

บันทึกเมื่อ 2026-12-24

## ดีไซน์อ้างอิง
Figma: https://www.figma.com/design/hV2JcwKTOLuWz2evezLxrj/redesing_ITD336?node-id=77-993
ผู้ใช้ค่อนข้างโอเคกับ **ทางเลือก 3** (สีตามภาพตัวอย่าง) หน้า flow ใน Figma ยังไม่ได้ปรับตาม

## ข้อกำหนดของการ์ดประวัติ
1. ปุ่มหลัก "คืนกุญแจ" อยู่ขวา
2. **เปลี่ยน logic (รอทีมยืนยัน):** รายการที่ "กำลังใช้งาน" (รับกุญแจแล้ว) ต้องไม่มี "ยกเลิกคำขอ" เหลือเฉพาะ "คืนกุญแจ"
3. การยกเลิกต้องมีกล่องยืนยัน (ปุ่ม "ไม่ยกเลิก" / "ยืนยันยกเลิก")
4. วัตถุประสงค์ยาวตัดด้วย … และกด "ดูเต็ม" / "ย่อ" ได้
5. ข้อความวันเวลาใช้สีเข้มขึ้น (ใน Figma ใช้ #3d3d5c)

## พฤติกรรมปัจจุบันของข้อ 2 (อ่านจากโค้ดบน branch นี้ ยังไม่ได้ทดสอบกับฐานข้อมูลจริง)
- `supabase/migrations/0122_require_key_request_cancellation_owner.sql`: `cancel_my_key_request` อนุญาตเมื่อสถานะ `PENDING_APPROVAL` หรือ `APPROVED` และยังไม่พ้น `ends_at`
- `supabase/migrations/0111_room_approval_settings.sql` (`get_my_key_requests_v2`): `can_cancel` และ `can_return` เป็นจริงพร้อมกันได้ เมื่อ `APPROVED`, ถึง `starts_at` แล้ว และยังไม่พ้น `ends_at`
- ไม่พบคำสั่งใน migrations ที่เปลี่ยน `key_requests` เป็น `IN_USE` และระบบไม่มีข้อมูลว่ารับกุญแจจริงแล้วหรือยังสำหรับ key request (ต้องตรวจซ้ำ)
- จุดที่แสดงปุ่มยกเลิก: `src/features/keys/pages/AccountKeyRequestHistoryPage.tsx`, `src/features/keys/components/KeyBoardList.tsx`
- ทางยกเลิกอื่น: `supabase/functions/direct-email-cancel/` (ลิงก์ในอีเมล) และ `src/features/keys/pages/KeyRequestActionPage.tsx`
- กล่องยืนยันมีอยู่แล้ว: `src/shared/components/ConfirmDialog.tsx`

## ก่อนแก้
- ให้ทีมยืนยันว่าอะไรคือ "กำลังใช้งาน" (ถึงเวลาเริ่มแล้ว หรือเจ้าหน้าที่ส่งมอบกุญแจแล้ว)
- การซ่อนปุ่มใน UI อย่างเดียวไม่พอ ต้องบังคับที่ฐานข้อมูลด้วย migration ใหม่ (ดู `AGENTS.md`) และห้ามรันกับฐานข้อมูล Production โดยไม่ได้รับอนุญาต
