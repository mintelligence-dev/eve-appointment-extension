# eve Appointment Extension

รับนัดผ่าน LINE Official Account สำหรับธุรกิจที่รับนัด (คลินิก ร้านตัดผม สปา ฯลฯ) ลูกค้าเลือกบริการ ผู้ให้บริการ และเวลาจากการ์ด Flex แล้วระบบจองลง Google Calendar ตั้งค่าแต่ละร้านได้จาก Google Sheet โดยไม่ต้องแก้โค้ด สร้างสำหรับ agent ของ [eve](https://eve.dev) มีคลินิกสมมติเป็นตัวอย่าง

[![CI](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![eve](https://img.shields.io/badge/eve-1.5-black)](https://eve.dev)
[![LINE](https://img.shields.io/badge/LINE-Messaging%20API-06C755?logo=line&logoColor=white)](https://developers.line.biz/en/docs/messaging-api/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![eve on npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment?label=eve)](https://www.npmjs.com/package/@mintelligence/eve-appointment)
[![core on npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment-core?label=core)](https://www.npmjs.com/package/@mintelligence/eve-appointment-core)

[English](README.md) · **ภาษาไทย**

> **เป็น PoC ใช้ข้อมูลสมมติเท่านั้น ห้ามใส่ข้อมูลลูกค้าจริง** เพราะข้อความวิ่งผ่าน provider ของโมเดล (PDPA)

ติดตั้ง agent ตัวอย่างเป็นของคุณเอง ปุ่มจะถาม LINE channel, Service Account และ calendar ของ Google และ key ของ AI Gateway ([ทีละขั้น](#deploy-agent-ตัวอย่าง)):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension&root-directory=examples%2Fappointment-agent&project-name=clinic-appointment&repository-name=clinic-appointment&env=LINE_CHANNEL_SECRET,LINE_CHANNEL_ACCESS_TOKEN,GOOGLE_CLIENT_EMAIL,GOOGLE_PRIVATE_KEY,GOOGLE_CALENDAR_ID,CONFIG_SHEET_ID,AI_GATEWAY_API_KEY&envDefaults=%7B%22CONFIG_SHEET_ID%22%3A%22demo%22%7D&envDescription=LINE%20Messaging%20API%20credentials%2C%20Google%20service%20account%2C%20Google%20Calendar%20ID%2C%20shop-data%20Google%20Sheet%20ID%20%28or%20demo%29%2C%20and%20an%20AI%20Gateway%20key%20with%20a%20spending%20limit.&envLink=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension%2Fblob%2Fmain%2Fdocs%2Fconfiguration.md)

> แพ็กเกจเปลี่ยนชื่อแล้ว: `@eve-appointment-extension/eve` เป็น `@mintelligence/eve-appointment` และ `@eve-appointment-extension/core` เป็น `@mintelligence/eve-appointment-core` ดู[บันทึกการเปลี่ยนแปลง](CHANGELOG.md)

## ลองบน LINE

<img src="docs/assets/demo-line-qr.png" alt="QR code สำหรับเพิ่มเพื่อน Glow Skin Clinic demo บน LINE" width="160" align="right">

**Live demo: [Glow Skin Clinic](https://line.me/R/ti/p/@788bmypl)** (LINE `@788bmypl`) สแกน QR ด้วยแอป LINE หรือเปิดลิงก์บนมือถือ แล้วลองพิมพ์ *"Can I book Botox tomorrow afternoon?"* กดเลือกเวลาบนการ์ด ใส่ชื่อสมมติกับเบอร์รูปแบบไทย (เช่น `081 234 5678`) แล้วกดยืนยัน

- เป็น agent ตัวอย่างในโหมดภาษาอังกฤษ (`APPOINTMENT_LANGUAGE=en`, `CONFIG_SHEET_ID=demo-en`) คลินิกสมมติที่ต่อกับ Google Calendar จริง
- **ใช้ข้อมูลสมมติเท่านั้น** นัดทั้งหมดถูกลบทุกคืนตี 3 เวลาไทย (`DEMO_RESET_BOOKINGS=true`)
- พิมพ์ `start over` เพื่อเริ่มใหม่

<br clear="right">

## ใน repo นี้มีอะไร

| | คืออะไร | ใช้อย่างไร |
|---|---|---|
| [`packages/eve`](packages/eve) | eve extension: LINE channel, tool จองคิว 4 ตัว, คำสั่งขั้นตอนการจอง และการ์ด Flex (เลือกคน เลือกเวลา สรุปการจอง) | `npm install @mintelligence/eve-appointment` แล้ว mount ([เริ่มเร็ว](#เริ่มเร็ว-ใส่ลง-agent-ของคุณ)) |
| [`packages/core`](packages/core) | กฎการจองล้วนๆ ไม่ผูกกับ LINE หรือ eve: คำนวณเวลาว่าง วันหยุดนักขัตฤกษ์ไทย ข้อมูลร้านจาก Google Sheet calendar ของผู้ให้บริการ และการตรวจก่อนจอง | `npm install @mintelligence/eve-appointment-core` |
| [`examples/appointment-agent`](examples/appointment-agent) | agent รับนัดสำเร็จรูปที่สร้างบน extension: บทบาท การเลือกโมเดล และค่าตั้งจาก environment variables [แต่ละไฟล์ทำอะไร และข้อความเดินทางอย่างไร](examples/appointment-agent/README.th.md) | [deploy เป็นของคุณเอง](#deploy-agent-ตัวอย่าง) |
| [`templates/`](templates) | template ข้อมูลร้านสำหรับทำ Google Sheet | [ตั้งค่าข้อมูลร้าน](#ตั้งค่าข้อมูลร้าน-google-sheet) |
| [`docs/`](docs) | คู่มือทีละขั้น ภาษาอังกฤษ (`*.md`) และไทย (`*.th.md`) | มีลิงก์ในแต่ละหัวข้อด้านล่าง |

## ทำงานอย่างไร

```
ลูกค้า ── LINE ──▶ /eve/v1/line ── eve channel: ตรวจลายเซ็น · ทิ้ง event ที่ส่งซ้ำ · state อยู่ใน session
                        │
                        ├─ ปุ่มบนการ์ด (เลือกคน / เลือกเวลา / ยืนยัน) ──▶ ส่งเข้า agent เป็นคำตอบของลูกค้า
                        │
                        └─ eve agent ── list_staff · get_available_slots · review_booking · book_appointment
                                │                                   │
                                │ ข้อมูลร้านทุก turn                  │ เวลาว่าง/ไม่ว่าง · สร้าง event
                                ▼                                   ▼
                        Google Sheet (cache 1 นาที)          Google Calendar (ของร้าน / รายคน)
                                                                    │
ลูกค้า ◀── คำตอบ + การ์ด Flex (reply) ◀──────────────────────────────┘
```

1. **รับนัดใน LINE** agent ถามบริการ แล้วแสดงการ์ดให้เลือกหมอ/พนักงาน (ถ้าร้านแยกคน) และการ์ดเวลาว่าง ลูกค้ากดเลือกแทนการพิมพ์
2. **ยืนยันก่อนจอง** `review_booking` ตรวจทุกอย่างแล้วแสดงการ์ดสรุปพร้อมปุ่ม **ยืนยัน** / **เปลี่ยน** มีแค่ปุ่มยืนยันที่นำไปสู่ `book_appointment` ซึ่งตรวจเวลาซ้ำอีกครั้งก่อนเขียน
3. **จองลง Google Calendar** เวลาว่างมาจาก event จริง แต่ละคนมี calendar ของตัวเองได้ และมีสำเนาทุกการจองใน calendar รวมของร้าน
4. **ตั้งค่าร้านจาก Google Sheet** ชื่อร้าน บริการและความยาว เวลาทำการ วันปิด ผู้ให้บริการ และกฎของร้าน แก้แล้วมีผลภายใน 1 นาที ไม่ต้อง deploy ใหม่ ถ้าไม่มี Sheet ใช้คลินิกสมมติ
5. **ปิดตามวันหยุดนักขัตฤกษ์ไทยอัตโนมัติ** และตั้งวันปิด/เปิดพิเศษรายวันได้ในแท็บ `closures`
6. **ใช้โมเดลไหนก็ได้ที่มีใน Vercel AI Gateway** ใช้ `AI_GATEWAY_API_KEY` ตัวเดียว และเปลี่ยนรุ่นด้วย `AI_MODEL` (ค่าเริ่มต้น `anthropic/claude-sonnet-5`)

## การป้องกัน

| กฎ | บังคับอย่างไร |
|---|---|
| webhook ปลอมถูกปฏิเสธ | channel ตรวจ `x-line-signature` ด้วย `LINE_CHANNEL_SECRET` eve ทิ้ง event ที่ LINE ส่งซ้ำโดยใช้ `webhookEventId` เป็น `idempotencyKey` และไม่ทำคำสั่ง "เริ่มใหม่" ที่ถูกส่งซ้ำ |
| agent ไม่แต่งเวลาว่างหรือการจองขึ้นเอง | เวลาว่างมาจาก `get_available_slots` เท่านั้น ถ้า tool ตอบ `ok: false` agent จะบอกว่ายังตรวจตารางไม่ได้และให้ช่องทางติดต่อร้าน และไม่บอกว่า "จองแล้ว" จนกว่า `book_appointment` ตอบ `ok: true` (กฎอยู่ใน `packages/eve/extension/instructions/1-booking.md`) |
| ไม่จองถ้าลูกค้ายังไม่ยืนยัน | `review_booking` ไม่เขียนอะไรเลย `book_appointment` ทำงานหลังลูกค้ายืนยัน และตรวจเวลาซ้ำ เพราะอาจมีคนจองตัดหน้าระหว่างนั้น |
| เวลาเดียวไม่กลายเป็น 2 การจอง | id ของ event คำนวณจาก calendar + เวลาเริ่ม Google จึงปฏิเสธการจองที่สองในเวลาเดียวกัน (409) ลูกค้าคนเดิมที่ลองซ้ำได้การจองเดิมคืน คนอื่นได้ "เวลานี้ถูกจองแล้ว" พร้อมเวลาอื่น |
| ขอข้อมูลเท่าที่จำเป็น | ขอแค่ชื่อเล่นกับเบอร์โทร ไม่ขอเลขบัตรประชาชนหรือที่อยู่ ผลของ tool และการ์ดแสดงเบอร์แบบปิดบางส่วน |
| ลูกค้าพาโมเดลออกนอกเรื่องการจองไม่ได้ | ปิด default tools ของ eve (bash, ไฟล์, ค้นเว็บ) ด้วย `defaultTools: false` โมเดลจึงมีแค่ tool จองคิว 4 ตัว |
| Sheet เสียไม่ทำให้ลูกค้าเข้าใจผิด | ค่าผิดจะใช้ข้อมูลร้านชุดล่าสุดที่ถูกต้องและ log แถวที่ผิด ถ้าอ่าน Sheet ไม่ได้เลย agent จะบอกว่าระบบขัดข้อง ไม่เอาบริการของคลินิกสมมติมาเสนอ |

## เริ่มเร็ว: ใส่ลง agent ของคุณ

มี eve agent อยู่แล้ว? ติดตั้ง extension:

```bash
npm install @mintelligence/eve-appointment
```

แล้ว mount ด้วยไฟล์เดียว:

```ts
// agent/extensions/appointment.ts
import appointment from "@mintelligence/eve-appointment";

export default appointment({
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    privateKey: process.env.GOOGLE_PRIVATE_KEY,
  },
  calendarId: process.env.GOOGLE_CALENDAR_ID,   // ไม่ใส่: agent บอกลูกค้าว่ายังตรวจตารางไม่ได้
  configSheetId: process.env.CONFIG_SHEET_ID,   // ไม่ใส่หรือ "demo": ใช้คลินิกสมมติ
});
```

agent จะได้ channel `appointment__line` (webhook ที่ `/eve/v1/line`) tool `appointment__list_staff`, `appointment__get_available_slots`, `appointment__review_booking` และ `appointment__book_appointment` และคำสั่งขั้นตอนการจอง extension บอกแค่ขั้นตอนการจอง agent ของคุณยังคงบทบาทและโมเดลของตัวเอง ใส่ `LINE_CHANNEL_ACCESS_TOKEN` และ `LINE_CHANNEL_SECRET` ใน env ของ agent และปิด default tools ของ eve ด้วย `defaultTools: false` ใน `agent/agent.ts` เพราะใครที่เพิ่มเพื่อนก็คุยกับ agent ได้

[`examples/appointment-agent/appointment.config.ts`](examples/appointment-agent/appointment.config.ts) ตั้งทุกค่าจาก environment variables ค่าตั้งทั้งหมดอธิบายไว้ใน [`packages/eve`](packages/eve)

ต้องใช้ eve 1.4 ขึ้นไป และ Node.js 24

## Deploy agent ตัวอย่าง

1. กด **Deploy with Vercel** แล้ว sign in
2. กรอกค่า (ดู[ตารางด้านล่าง](#ค่าที่ถามตอน-deploy)) แล้ว deploy ปล่อย `CONFIG_SHEET_ID` เป็น `demo` ไว้ก่อนเพื่อเริ่มด้วยคลินิกสมมติ
3. ใน LINE Official Account Manager → **ตั้งค่า → การตั้งค่าการตอบกลับ** เปิด **Webhook** และปิด **ข้อความตอบกลับอัตโนมัติ** ไม่งั้น LINE จะตอบแข่งกับ agent
4. ใน LINE Developers Console → channel → **Messaging API** ตั้ง **Webhook URL** เป็น `https://<โดเมนของคุณ>/eve/v1/line` กด **Verify** แล้วเปิด **Use webhook** ถ้าเปิด Deployment Protection ไว้กับ Production LINE จะเรียก webhook ไม่ได้
5. (ไม่บังคับ) จองลงปฏิทินจริง: ทำตาม[ตั้งค่า Google Calendar](#ตั้งค่า-google-calendar)
6. (ไม่บังคับ) ใช้บริการและเวลาของร้านคุณเอง: ทำตาม[ตั้งค่าข้อมูลร้าน](#ตั้งค่าข้อมูลร้าน-google-sheet)
7. **Redeploy** หลังแก้ค่า แล้วเพิ่มบอทเป็นเพื่อนด้วย QR code ในแท็บ Messaging API แล้วลองขอจองคิว

วิธี deploy ด้วย CLI และสิ่งที่ต้องตรวจหลัง deploy อยู่ใน [docs/deploy.th.md](docs/deploy.th.md)

### ค่าที่ถามตอน deploy

| ตัวแปร | คืออะไร | เอามาจากไหน |
|---|---|---|
| `LINE_CHANNEL_SECRET` | ตรวจลายเซ็น webhook **จำเป็น** ถ้าไม่มีค่า LINE webhook จะตอบ 503 | LINE Developers Console → channel → Basic settings → **Channel secret** |
| `LINE_CHANNEL_ACCESS_TOKEN` | token สำหรับส่งข้อความ LINE **จำเป็น** | LINE Developers Console → channel → Messaging API → **Channel access token (long-lived)** → Issue |
| `AI_GATEWAY_API_KEY` | key ของโมเดล ควรตั้งงบไว้ | Vercel → **AI Gateway** → API Keys → Create key แล้วตั้ง budget ([การเลือกโมเดล](docs/configuration.th.md#การเลือกโมเดล)) |
| `GOOGLE_CLIENT_EMAIL` | service account ที่อ่าน Sheet และเขียน calendar | `client_email` ในไฟล์ JSON key ของ service account ([ตั้งค่า Google Calendar](#ตั้งค่า-google-calendar)) |
| `GOOGLE_PRIVATE_KEY` | key ของ service account นั้น | `private_key` ในไฟล์ JSON เดียวกัน ใส่ทั้งค่า |
| `GOOGLE_CALENDAR_ID` | calendar ที่เก็บการจอง | Google Calendar → ตั้งค่าของ calendar → **ผสานรวมปฏิทิน** → รหัสปฏิทิน |
| `CONFIG_SHEET_ID` | Sheet ข้อมูลร้าน `demo` (กรอกไว้ให้) = คลินิกสมมติ | ID ใน URL ของ Sheet ([ตั้งค่าข้อมูลร้าน](#ตั้งค่าข้อมูลร้าน-google-sheet)) |

ลองครั้งแรกปล่อยค่า Google ว่างได้ agent ยังตอบได้ แต่จะบอกลูกค้าว่ายังตรวจตารางไม่ได้ ตั้งแต่กันยายน 2024 สร้าง Messaging API channel ตรงใน LINE Developers Console ไม่ได้แล้ว ให้สร้าง LINE Official Account ใน [LINE Official Account Manager](https://manager.line.biz/) แล้วเปิด Messaging API จากที่นั่น

## ตั้งค่า Google Calendar

ทำครั้งเดียวใน Google Cloud Console และ Google Calendar ([คู่มือเต็ม](docs/google-calendar.th.md)):

1. เปิด **Google Calendar API** (และ **Google Sheets API** ถ้าจะใช้ Sheet ของร้านเอง)
2. สร้าง **service account** (ไม่ต้องให้ role) แล้วดาวน์โหลด **JSON key** ห้าม commit ไฟล์ key
3. สร้าง calendar สำหรับการจอง แชร์ให้ `client_email` ของ service account ด้วยสิทธิ์ **ทำการเปลี่ยนแปลงกิจกรรม** แล้วคัดลอก **รหัสปฏิทิน**
4. ใส่ `GOOGLE_CLIENT_EMAIL` `GOOGLE_PRIVATE_KEY` และ `GOOGLE_CALENDAR_ID` แล้ว **Redeploy**

event ที่ไม่ได้ตั้งเป็น **ว่าง** จะกันเวลานั้นไว้ จึงกันช่วงพักเที่ยงได้ด้วยการสร้าง event ธรรมดา

## ตั้งค่าข้อมูลร้าน (Google Sheet)

([คู่มือเต็ม](docs/google-sheet.th.md))

1. อัปโหลด [`templates/business-config-template.xlsx`](templates/business-config-template.xlsx) ขึ้น Google Drive แล้วบันทึกเป็น Google Sheet
2. กรอกแท็บ `settings` และ `services` แท็บ `staff` ถ้าหมอ/พนักงานแต่ละคนมี calendar ของตัวเอง และ `closures` สำหรับวันปิด/เปิดพิเศษ ห้ามเปลี่ยนชื่อแท็บหรือหัวตาราง
3. แชร์ Sheet ให้ `client_email` ของ service account เป็น **ผู้มีสิทธิ์อ่าน**
4. ใส่ `CONFIG_SHEET_ID` เป็น ID ใน URL ของ Sheet แล้ว **Redeploy** ครั้งเดียว หลังจากนั้นแก้ Sheet แล้วมีผลภายใน 1 นาที

## agent ตัวอย่าง

[`examples/appointment-agent/README.th.md`](examples/appointment-agent/README.th.md) อธิบายแต่ละไฟล์ในโฟลเดอร์ ข้อความหนึ่งข้อความเดินทางจาก LINE ไปถึง Google Calendar อย่างไร และวิธีปรับเป็นของคุณเอง

### Environment variables

ทุกตัวแปรอธิบายไว้ใน [`.env.example`](examples/appointment-agent/.env.example) และ [docs/configuration.th.md](docs/configuration.th.md) **ห้าม commit `.env.local` หรือค่าจริง** จำเป็น: `LINE_CHANNEL_SECRET` และ `LINE_CHANNEL_ACCESS_TOKEN` (ถ้าไม่มี webhook จะตอบ 503 แต่ส่วนอื่นของ agent ยังรันได้) และ key ของโมเดล: `AI_GATEWAY_API_KEY` ถ้าจะจองลงปฏิทินจริง: `GOOGLE_CLIENT_EMAIL` `GOOGLE_PRIVATE_KEY` และ `GOOGLE_CALENDAR_ID` (หรือแบบเดิม `GOOGLE_SERVICE_ACCOUNT_KEY` คือ JSON ทั้งไฟล์ในบรรทัดเดียว) ถ้าจะใช้ข้อมูลร้านเอง: `CONFIG_SHEET_ID` ไม่บังคับ: `AI_MODEL` เป็น id แบบ `provider/model` ที่มีใน AI Gateway แก้ค่าใน Vercel แล้วต้อง **Redeploy** ถึงจะมีผล

### ค่าใช้จ่าย

**LINE:** reply ฟรี push นับโควตารายเดือนของแพ็กเกจ LINE Official Account reply token เก็บใน session ของ eve ทุก serverless instance จึงตอบแบบฟรีได้ภายในราว 50 วินาที ถ้าคำตอบช้ากว่านั้นจะส่งเป็น push แทน

**โมเดล:** คิดตาม token ผ่าน [AI Gateway](https://vercel.com/docs/ai-gateway/pricing) ตามราคาของ provider **ยังไม่ได้วัดจากการใช้งานจริง** ตั้ง budget ของ key ไว้เป็นเพดานค่าใช้จ่าย

**บริการอื่น:** Google Calendar และ Sheets API ฟรีภายในโควตา Vercel แพ็กเกจ Hobby ใช้ลองได้ แต่ใช้เชิงพาณิชย์ต้องเป็น Pro

## พัฒนาต่อ

ต้องใช้ **Node.js 24**

```bash
npm install                                     # ทั้ง workspace
cp examples/appointment-agent/.env.example examples/appointment-agent/.env.local   # ค่า LINE + AI_GATEWAY_API_KEY
npm run dev                                     # eve dev ที่ http://127.0.0.1:2000
cloudflared tunnel --url http://localhost:2000  # LINE เรียกได้แค่ HTTPS
```

แล้วตั้ง Webhook URL ของ channel เป็น `https://<tunnel>/eve/v1/line` ([ตั้งค่า LINE](docs/line.th.md)) ถ้าไม่มี `AI_GATEWAY_API_KEY` ให้รัน `npx eve link` ครั้งเดียวเพื่อใช้สิทธิ์ AI Gateway ของ Vercel project ที่ link ไว้

| คำสั่ง | |
|---|---|
| `npm run dev` | รัน agent ตัวอย่างในเครื่อง (build core ก่อน) |
| `npm test` | unit test ของ `packages/core` (คำนวณเวลาว่าง ไม่ต้องมี key) |
| `npm run typecheck` | ตรวจ type ทั้ง workspace |
| `npm run build` | build core, extension และ agent ตัวอย่าง |
| `npm run deploy -w appointment-agent` | deploy agent ตัวอย่างขึ้น Vercel production (`eve deploy`) |

```
packages/
  core/                          @mintelligence/eve-appointment-core · ไม่ผูกกับ LINE หรือ eve · มี unit test
    src/settings.ts              Google credentials, calendar ของร้าน และ Sheet ID ที่แอปตั้งให้
    src/config.ts                ข้อมูลร้านจาก Sheet (cache 1 นาที) หรือคลินิกสมมติ
    src/config-schema.ts         รูปแบบข้อมูลร้าน ค่าเริ่มต้น และการตรวจค่าใน Sheet
    src/slots.ts                 คำนวณเวลาว่าง (ไม่เรียกเน็ต)
    src/calendar.ts              Google Calendar: เวลาไม่ว่าง การจอง calendar รวม
    src/staff.ts                 เลือกหมอ/พนักงานและ calendar ของคนนั้น
    src/holidays.ts              วันหยุดนักขัตฤกษ์ไทย (cache 6 ชั่วโมง) + วันปิด/เปิดพิเศษ
    src/booking.ts               การตรวจก่อนจองที่ review และ book ใช้ร่วมกัน
  eve/                           @mintelligence/eve-appointment · extension ที่ agent mount
    extension/extension.ts       config: Google credentials, calendar, Sheet, ชื่อบอท
    extension/channels/line.ts   LINE channel: การ์ดจากผลของ tool ปุ่มบนการ์ด คำสั่ง "เริ่มใหม่"
    extension/tools/             list_staff · get_available_slots · review_booking · book_appointment
    extension/instructions/      ขั้นตอนและกฎการจอง ข้อมูลร้านและเวลาปัจจุบันทุก turn
    extension/lib/               การ์ด Flex และการเข้ารหัส postback
examples/appointment-agent/      agent ตัวอย่าง ที่ปุ่ม Deploy ติดตั้งให้
  appointment.config.ts          ค่าตั้งของ extension อ่านจาก environment variables
  agent/agent.ts                 โมเดล (AI_MODEL ผ่าน AI Gateway) และ defaultTools: false
  agent/extensions/appointment.ts  mount extension ด้วย config ด้านบน
  agent/instructions.md          บทบาทและวิธีพูด
  .env.example                   environment variables ทั้งหมด
templates/                       template ข้อมูลร้านสำหรับทำ Google Sheet
docs/                            คู่มือตั้งค่า (อังกฤษ *.md · ไทย *.th.md)
```

สร้างด้วย [eve](https://eve.dev) · Vercel AI SDK 7 และ AI Gateway · eve channel (`defineChannel`) กับ [`@mintelligence/chat-adapter-line`](https://github.com/mintelligence-dev/chat-adapter-line) · LINE Messaging API · Google Calendar และ Sheets API · Zod 4 · TypeScript 7

## ข้อจำกัด

- **ใช้ข้อมูลสมมติเท่านั้น** ข้อความวิ่งผ่าน provider ของโมเดล (PDPA)
- **1 calendar รับได้ 1 การจองต่อเวลา** event ที่ไม่ได้ตั้งเป็นว่างจะกันเวลานั้น
- **ยกเลิกหรือเลื่อนนัดใน calendar ของหมอ/พนักงานคนนั้น** การแก้ใน calendar รวมไม่ sync กลับ และ agent ยังยกเลิกหรือเลื่อนนัดให้ไม่ได้
- **test อัตโนมัติครอบแค่การคำนวณเวลาว่างใน `packages/core`** LINE channel และ tool ตรวจด้วยมือ

## ร่วมพัฒนา

ยินดีรับ issue และ pull request ทั้งภาษาไทยและอังกฤษ รัน `npm run typecheck` `npm test` และ `npm run build` ให้ผ่านก่อนเปิด PR และเปิด issue ก่อนถ้าเป็นการเปลี่ยนใหญ่ ห้าม commit key หรือ `.env.local` ดูกฎใน [CONTRIBUTING.md](CONTRIBUTING.md) [Code of Conduct](CODE_OF_CONDUCT.md) และแจ้งช่องโหว่แบบส่วนตัวตาม [SECURITY.md](SECURITY.md)

## ผู้ร่วมพัฒนา

- [Piito12](https://github.com/Piito12) (Sitthipong Wongpratum): ผู้เขียน appointment agent ตัวแรก
- ทีม M Intelligence

## License

[MIT](LICENSE) © 2026 M Intelligence
