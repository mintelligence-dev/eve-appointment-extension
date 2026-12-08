# Environment variables และการเลือกโมเดล

[← กลับ README](../README.th.md) · [English](configuration.md)


ทุกค่าเป็น secret **ห้าม commit** ตอนรัน local ให้ใส่ใน `.env.local` (ถูก ignore ใน git แล้ว) ตอน deploy ให้ใส่ใน Vercel → Project → **Settings → Environment Variables** (ปุ่ม Deploy จะขอ LINE, Google, `CONFIG_SHEET_ID` และ `AI_GATEWAY_API_KEY` ให้กรอกตอนสร้าง project)

| ตัวแปร | จำเป็น | ใช้ทำอะไร |
|---|---|---|
| `LINE_CHANNEL_SECRET` | ✅ | ตรวจลายเซ็น webhook ของ LINE |
| `LINE_CHANNEL_ACCESS_TOKEN` | ✅ | ส่งข้อความตอบกลับลูกค้า |
| `GOOGLE_CLIENT_EMAIL` | แนะนำ | ค่า `client_email` ในไฟล์ JSON key ของ service account ใช้คู่กับ `GOOGLE_PRIVATE_KEY` เพื่ออ่านและจองคิวใน Google Calendar และอ่าน Sheet |
| `GOOGLE_PRIVATE_KEY` | แนะนำ | ค่า `private_key` ในไฟล์ JSON key เดียวกัน ตั้งแต่ `-----BEGIN PRIVATE KEY-----` จนจบ |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | ไม่บังคับ | แบบเดิม: JSON key ทั้งก้อนในบรรทัดเดียว ใช้แทน 2 ค่าข้างบนได้ |
| `GOOGLE_CALENDAR_ID` | แนะนำ | calendar ที่ใช้เก็บนัด ถ้า[แยกหมอ/พนักงาน](google-sheet.th.md#แยกหมอพนักงาน-แท็บ-staff) จะเป็น calendar รวมที่เก็บสำเนาทุกนัดให้เจ้าของดู (ไม่ใส่ก็ได้) |
| `CONFIG_SHEET_ID` | ไม่บังคับ | Google Sheet ที่เก็บข้อมูลร้าน (ดู [ตั้งค่าข้อมูลร้าน](google-sheet.th.md)) เว้นว่างหรือ `demo` = ใช้คลินิกสมมติ `demo-en` = คลินิกเดียวกันภาษาอังกฤษ ปุ่ม Deploy กรอก `demo` ไว้ให้ ถ้าจะใช้ข้อมูลร้านเองให้เปลี่ยนเป็น Sheet ID |
| `AI_GATEWAY_API_KEY` | ✅ | key ของ Vercel AI Gateway สำหรับโมเดล ควรตั้งงบไว้ บน Vercel ใช้ OIDC token ของ deployment แทนได้ แต่ไม่มีงบจำกัดของตัวเอง |
| `AI_MODEL` | ไม่บังคับ | id แบบ `provider/model` ที่มีใน AI Gateway ค่าเริ่มต้น `anthropic/claude-sonnet-5` |
| `APPOINTMENT_LANGUAGE` | ไม่บังคับ | `th` (ค่าเริ่มต้น) หรือ `en` ภาษาของการ์ด LINE และคำตอบของ agent ถ้าเป็น `en` ให้ใช้ร้านภาษาอังกฤษ (Sheet ของคุณ หรือ `CONFIG_SHEET_ID=demo-en`) |
| `DEMO_RESET_BOOKINGS` | ไม่บังคับ | สำหรับ demo สาธารณะเท่านั้น: `true` = ลบนัดที่ agent สร้างใน `GOOGLE_CALENDAR_ID` ทุกคืนตี 3 (เวลาไทย) ไม่แตะ event ที่คนสร้างเอง ร้านจริงให้เว้นว่าง |

> ถ้าไม่ใส่ค่า Google agent ยังรันได้ แต่จะตอบลูกค้าว่ายังตรวจสอบตารางไม่ได้ ถ้าไม่ใส่ค่า LINE agent ก็ยังรันได้ แต่ webhook ของ LINE จะตอบ 503 (รายละเอียดด้านล่าง)

### ตั้งค่า `.env.local`

สร้างไฟล์ `.env.local` ใน `examples/appointment-agent/` (คัดลอกจาก `.env.example` ในโฟลเดอร์เดียวกัน):

```bash
LINE_CHANNEL_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
LINE_CHANNEL_ACCESS_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| ตัวแปร | ใช้ทำอะไร | หาได้ที่ |
|---|---|---|
| `LINE_CHANNEL_SECRET` | ตรวจลายเซ็นว่า webhook มาจาก LINE จริง | LINE Developers Console → channel → **Basic settings** → Channel secret |
| `LINE_CHANNEL_ACCESS_TOKEN` | ส่งข้อความตอบกลับไปหาลูกค้า | LINE Developers Console → channel → **Messaging API** → Channel access token (long-lived) → **Issue** |

> ต้องมีทั้งสองค่าถึงจะใช้ LINE ได้ ถ้าไม่มี dev server ยังเปิดได้ เทสใน terminal ได้ และ `/eve/v1/line` จะตอบ 503

ค่า `GOOGLE_CLIENT_EMAIL` `GOOGLE_PRIVATE_KEY` และ `GOOGLE_CALENDAR_ID` ดูวิธีหาได้ที่หัวข้อ [ตั้งค่า Google Calendar](google-calendar.th.md)

### การเลือกโมเดล

โมเดลเรียกผ่าน [Vercel AI Gateway](https://vercel.com/docs/ai-gateway) เหมือน example ของ eve extension ตัวอื่น key เดียวใช้ได้ทุก provider ที่มีใน catalog

| ตัวแปร | ค่าเริ่มต้น | ตัวอย่าง |
|---|---|---|
| `AI_GATEWAY_API_KEY` | – | Vercel → **AI Gateway** → API Keys → Create key |
| `AI_MODEL` | `anthropic/claude-sonnet-5` | `anthropic/claude-haiku-5.5` (ถูกกว่า), `openai/gpt-5.6-luna`, `google/…` (ต้องมี prefix `provider/`) |

- **ตั้ง budget ของ key** (AI Gateway → Budgets) เป็นเพดานค่าใช้จ่าย และปิด auto top-up เพราะใครที่เพิ่มเพื่อน LINE OA ก็คุยกับ agent ได้
- คิดค่าใช้จ่ายตาม token ตามราคาของ provider ผ่านบัญชี Vercel ที่เป็นเจ้าของ key
- **บน Vercel ถ้าไม่ใส่ key** จะใช้ OIDC token ของ deployment ใช้ได้ แต่ไม่มีงบจำกัดของตัวเอง
- **ในเครื่องถ้าไม่มี key** ให้รัน `npx eve link` ครั้งเดียว env ที่ดึงมาจะมี `VERCEL_OIDC_TOKEN` ซึ่งหมดอายุราว 12 ชั่วโมง (หมดแล้วรันใหม่)
- `AI_MODEL` ถูกอ่านตอน eve build agent ต้อง restart `npm run dev` หลังแก้ env และต้อง Redeploy บน Vercel
