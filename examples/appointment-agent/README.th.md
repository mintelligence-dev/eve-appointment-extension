# appointment-agent · eve agent ตัวอย่างที่รับนัดผ่าน LINE

[English](README.md) · **ภาษาไทย** · [← README ของ repo](../../README.th.md)

นี่คือ agent ที่ปุ่ม **Deploy with Vercel** ของ repo ติดตั้งให้ เป็น eve agent ขนาดเล็กที่ mount [`@mintelligence/eve-appointment`](../../packages/eve) แล้วเพิ่มของตัวเองแค่ 3 อย่าง: บทบาท โมเดล และค่าตั้ง งานรับนัดทั้งหมด (LINE channel, tool 4 ตัว, กฎการจอง และการ์ด Flex) มาจาก extension

## ในโฟลเดอร์นี้มีอะไร

| ไฟล์ | ทำอะไร | แก้เมื่อ |
|---|---|---|
| `appointment.config.ts` | อ่านค่าตั้งของ extension จาก environment variables ได้แก่ service account ของ Google, Calendar ID และ Sheet ID ของข้อมูลร้าน ทุกค่าไม่บังคับ ไม่ใส่เลย agent ก็ยังรันได้ | อยากเอาค่าตั้งมาจากที่อื่นนอกจาก env |
| `agent/extensions/appointment.ts` | mount extension ด้วย config นั้น ชื่อไฟล์คือ prefix ของ tool เช่น `appointment__list_staff` และของ channel คือ `appointment__line` ที่ `/eve/v1/line` | แทบไม่ต้องแก้ |
| `agent/agent.ts` | โมเดลที่เรียกผ่าน Vercel AI Gateway ใช้ `AI_MODEL` ถ้าไม่ตั้งจะเป็น `anthropic/claude-sonnet-5` และตั้ง `defaultTools: false` ลูกค้าจึงพาโมเดลไปใช้ shell, ไฟล์ หรือเว็บไม่ได้ | อยากเปลี่ยนโมเดลเริ่มต้น |
| `agent/instructions.md` | บทบาทและวิธีพูดเท่านั้น: ผู้ช่วยรับนัดภาษาไทยสุภาพ และบอกลูกค้าว่าเป็น AI ส่วนขั้นตอนและกฎการจองมาจาก extension | อยากเปลี่ยนน้ำเสียง |
| `agent/schedules/demo-reset.ts` | สำหรับ demo สาธารณะ: ลบนัดที่ agent สร้างทุกคืนตี 3 เวลาไทย ทำงานเฉพาะเมื่อ `DEMO_RESET_BOOKINGS=true` และไม่แตะ event ที่คนสร้างเอง | – |
| `agent/channels/eve.ts` | HTTP session API ของ eve สำหรับ TUI ของ `eve` และ deployment บน Vercel ของคุณ บน production จะปฏิเสธ request จากเบราว์เซอร์ (`placeholderAuth()`) | เพิ่มแชทบนเว็บที่มีระบบ login จริง |
| `.env.example` | environment variables ทุกตัว พร้อมบอกว่าหาค่าได้ที่ไหน | – |
| `package.json` · `vercel.json` · `tsconfig.json` | สมาชิกของ npm workspace สคริปต์ `build` จะ build `packages/core` ก่อน แล้วค่อยรัน `eve build` | – |
| `AGENTS.md` · `CLAUDE.md` | บันทึกของ eve สำหรับ coding agent ที่ทำงานในโฟลเดอร์นี้ | – |

**สิ่งที่ไม่ต้องมี:** ฐานข้อมูล, Redis หรือที่เก็บข้อมูลของตัวเอง
- ข้อมูลร้านอยู่ใน Google Sheet หรือใช้คลินิกสมมติที่มากับแพ็กเกจ
- การจองอยู่ใน Google Calendar
- state ของแชท (reply token ของ LINE และการ์ดที่รอส่ง) อยู่ใน session ของ eve

## ข้อความหนึ่งข้อความเดินทางอย่างไร

```
แอป LINE ──▶ POST /eve/v1/line            (appointment__line จาก extension)
               │ 1. ตรวจ x-line-signature ด้วย LINE_CHANNEL_SECRET (ผิด = 401, ไม่ได้ตั้งค่า = 503)
               │ 2. รับข้อความในแชท 1:1 หรือปุ่มบนการ์ดที่แปลงกลับเป็นข้อความ
               │ 3. ส่งเข้า eve session ของผู้ใช้ LINE คนนั้น
               │    · idempotencyKey = webhookEventId → event ที่ส่งซ้ำถูกทิ้ง
               │    · reply token เก็บใน channel state ของ session
               ▼
eve session ── instructions ทุก turn:
               │   agent/instructions.md   บทบาท (โฟลเดอร์นี้)
               │   1-booking.md            ขั้นตอนและกฎการจอง (extension)
               │   2-business.ts           ข้อมูลร้านจาก Sheet, cache 1 นาที (extension)
               │   3-current-time.ts       วันเวลาปัจจุบันเวลาไทย (extension)
               ▼
โมเดล (AI Gateway) ── เรียก tool ──▶ list_staff · get_available_slots · review_booking · book_appointment
               │                              │
               │                              ▼
               │                      @mintelligence/eve-appointment-core
               │                      คำนวณเวลาว่าง · วันหยุด · ตรวจก่อนจอง · Google Calendar / Sheets
               ▼
ผลของ tool เก็บเป็นการ์ดรอส่ง ──▶ คำตอบของโมเดล ──▶ การ์ด Flex 1 ใบ (หรือข้อความ)
               │
               ▼
LINE Reply API (ฟรี ถ้า token อายุไม่เกินราว 50 วินาที) · ไม่งั้นใช้ Push API (นับโควตา)
```

การจองหนึ่งครั้งใช้ราว 4 ข้อความ:

1. **ลูกค้าถาม** "พรุ่งนี้บ่ายมีคิวโบท็อกซ์ไหม"
   โมเดลเรียก `get_available_slots` แล้วลูกค้าได้**การ์ดเลือกเวลา** ถ้าร้านให้ลูกค้าเลือกคน `list_staff` จะแสดง**การ์ดเลือกคน**ก่อน
2. **ลูกค้ากดเวลา**
   channel แปลงการกดเป็นข้อความ ("ขอจอง… เวลา 14:00 น.") แล้วโมเดลขอชื่อเล่นกับเบอร์โทร
3. **ลูกค้าตอบชื่อกับเบอร์**
   โมเดลเรียก `review_booking` ซึ่งยังไม่เขียนอะไรลงปฏิทิน ลูกค้าได้**การ์ดสรุป**พร้อมปุ่มยืนยันหรือเปลี่ยน
4. **ลูกค้ากดยืนยัน**
   โมเดลเรียก `book_appointment` ซึ่งตรวจเวลาซ้ำอีกครั้งแล้วสร้าง event ใน Calendar ลูกค้าได้**การ์ดจองสำเร็จ**

ถ้าลูกค้าพิมพ์ "เริ่มใหม่" ระบบจะจบ session ของแชทนั้น ข้อความถัดไปจะเริ่มคุยใหม่

## รันในเครื่อง

รันจาก root ของ repo:

```bash
npm install
cp examples/appointment-agent/.env.example examples/appointment-agent/.env.local
npm run dev                                     # eve dev + TUI ที่ http://127.0.0.1:2000
```

- **ไม่ใส่ค่าอะไรเลย** ก็คุยกับคลินิกสมมติใน TUI ได้ ส่วนโมเดลให้รัน `npx eve link` ครั้งเดียว หรือใส่ `AI_GATEWAY_API_KEY` ถ้ายังไม่ใส่ค่า Google agent จะบอกว่ายังตรวจตารางไม่ได้
- **คุยผ่าน LINE:** ใส่ `LINE_CHANNEL_SECRET` และ `LINE_CHANNEL_ACCESS_TOKEN` แล้วรัน `cloudflared tunnel --url http://localhost:2000` จากนั้นตั้ง Webhook URL เป็น `https://<tunnel>/eve/v1/line` ([ตั้งค่า LINE](../../docs/line.th.md))
- **จองลงปฏิทินจริง:** ใส่ค่า Google ([ตั้งค่า Google Calendar](../../docs/google-calendar.th.md))

## Deploy ขึ้น Vercel

กดปุ่ม **Deploy with Vercel** ใน [README ของ repo](../../README.th.md#deploy-agent-ตัวอย่าง) ปุ่มจะตั้ง Root Directory เป็น `examples/appointment-agent` ให้ และถามค่าตามตารางด้านล่าง ถ้าจะ deploy ด้วย CLI ดู [docs/deploy.th.md](../../docs/deploy.th.md)

### Environment variables

| ตัวแปร | จำเป็นไหม | ถ้าไม่ใส่ |
|---|---|---|
| `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN` | สำหรับ LINE | agent รันได้ แต่ `/eve/v1/line` ตอบ 503 |
| `AI_GATEWAY_API_KEY` | ใช่ | บน Vercel ยังใช้ OIDC ได้ แต่ไม่มีงบจำกัดของตัวเอง ในเครื่องให้รัน `npx eve link` |
| `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` | สำหรับการจอง | agent บอกลูกค้าว่ายังตรวจตารางไม่ได้ |
| `GOOGLE_CALENDAR_ID` | สำหรับการจอง | เหมือนข้างบน |
| `CONFIG_SHEET_ID` | ไม่ | ว่างหรือ `demo` จะใช้ "คลินิกทำหน้า" (คลินิกสมมติ) |
| `AI_MODEL` | ไม่ | ใช้ `anthropic/claude-sonnet-5` |
| `APPOINTMENT_LANGUAGE` | ไม่ | `th` ถ้าตั้ง `en` การ์ด ปุ่ม และคำตอบเป็นภาษาอังกฤษ (ใช้คู่กับ `CONFIG_SHEET_ID=demo-en` หรือ Sheet ภาษาอังกฤษ) |
| `DEMO_RESET_BOOKINGS` | ไม่ | ถ้าตั้ง `true` จะลบนัดที่ agent สร้างทุกคืนตี 3 สำหรับ demo สาธารณะ (`agent/schedules/demo-reset.ts`) |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | ไม่ | แบบเดิม ใส่ JSON key ทั้งก้อนในบรรทัดเดียว แทนค่า Google 2 ตัวข้างบนได้ |

วิธีหาค่าแต่ละตัวอยู่ใน [docs/configuration.th.md](../../docs/configuration.th.md) แก้ค่าแล้วต้อง Redeploy

## ปรับเป็นของคุณเอง

- **ร้านอื่น:** คัดลอก [template ของ Sheet](../../templates/business-config-template.xlsx) กรอกข้อมูล แชร์ให้ service account แล้วตั้ง `CONFIG_SHEET_ID` ไม่ต้องแก้โค้ด และหลังตั้งครั้งแรกแล้วไม่ต้อง redeploy อีก ดู[ตั้งค่าข้อมูลร้าน](../../docs/google-sheet.th.md)
- **น้ำเสียงอื่น:** แก้ `agent/instructions.md` ห้ามย้ายกฎการจองมาไว้ที่นี่ เพราะกฎมาจาก extension และใช้กับทุกร้าน
- **ภาษาอังกฤษ:** ตั้ง `APPOINTMENT_LANGUAGE=en` แล้วใช้ `CONFIG_SHEET_ID=demo-en` (คลินิกสมมติภาษาอังกฤษ) หรือ Sheet ของร้านที่กรอกเป็นภาษาอังกฤษ
- **โมเดลอื่น:** ตั้ง `AI_MODEL` เป็น id แบบ `provider/model` ที่มีใน AI Gateway เช่น `anthropic/claude-haiku-5.5`
- **ใส่ใน agent ที่มีอยู่แล้ว:** ไม่ต้องใช้โฟลเดอร์นี้ ให้รัน `npm install @mintelligence/eve-appointment` แล้วคัดลอก `agent/extensions/appointment.ts` ไปใช้ ดู[เริ่มเร็ว](../../README.th.md#เริ่มเร็ว-ใส่ลง-agent-ของคุณ)

## สิ่งที่ทดสอบแล้ว

- **test อัตโนมัติ:**
  - unit test การคำนวณเวลาว่างใน `packages/core` รันด้วย `npm test`
  - CI build agent ตัวนี้โดยไม่ใส่ env
- **เวอร์ชัน 0.2.0 ทดสอบครบ flow:** ยิง LINE webhook ที่ลงลายเซ็นเข้า agent ที่ build แล้ว โดยใช้โมเดลจำลอง และให้ API ของ LINE กับ Google ตอบในเครื่อง
  - การ์ดเลือกเวลา การ์ดสรุป และการ์ดจองสำเร็จ ส่งผ่าน Reply API ครบ และสร้าง event ใน Calendar ได้
  - event ที่ส่งซ้ำถูกทิ้ง "เริ่มใหม่" ใช้ได้ ข้อความในกลุ่มถูกข้าม และไม่มีการ push เลย
- **ยังไม่ได้ทดสอบ:** กับ LINE OA จริง โมเดลจริง และปฏิทินจริง

## ข้อจำกัดที่รู้แล้ว

- **ใช้ข้อมูลสมมติเท่านั้น** เพราะข้อความวิ่งผ่าน provider ของโมเดล (PDPA)
- **agent ยกเลิกหรือเลื่อนนัดไม่ได้** ร้านต้องทำเองใน calendar ของคนนั้น
- **1 calendar รับได้ 1 การจองต่อเวลาเริ่ม** event ที่ไม่ได้ตั้งเป็นว่างจะกันเวลานั้น
