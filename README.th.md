# eve Appointment Extension

ผู้ช่วย AI รับนัดผ่าน LINE สำหรับธุรกิจที่รับนัด (คลินิก ร้านตัดผม สปา ฯลฯ) จองลง Google Calendar และตั้งค่าร้านได้จาก Google Sheet โดยไม่ต้องแก้โค้ด สร้างด้วย [eve](https://eve.dev)

ใช้ได้ 2 แบบ: deploy agent สำเร็จรูปใน repo นี้ด้วยปุ่มด้านล่าง หรือ[ใส่ extension](#ใช้กับ-eve-agent-ของคุณเอง)ลงใน eve agent ที่มีอยู่แล้ว

[![CI](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment?label=npm%20%40mintelligence%2Feve-appointment)](https://www.npmjs.com/package/@mintelligence/eve-appointment)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![eve](https://img.shields.io/badge/eve-1.5-black)](https://eve.dev)
[![Node](https://img.shields.io/badge/Node-24.x-5fa04e?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

> เปลี่ยนชื่อแล้ว: แพ็กเกจเดิมชื่อ `@eve-appointment-extension/eve` และ `@eve-appointment-extension/core` ตอนนี้เป็น `@mintelligence/eve-appointment` และ `@mintelligence/eve-appointment-core` โค้ดเหมือนเดิม ชื่อเดิมถูก deprecate บน npm แล้ว
[![LINE](https://img.shields.io/badge/LINE-Messaging%20API-06c755?logo=line&logoColor=white)](https://developers.line.biz/en/docs/messaging-api/)

[English](README.md) · **ภาษาไทย**

> **เป็น PoC ใช้ข้อมูลสมมติเท่านั้น ห้ามใส่ข้อมูลลูกค้าจริง** เพราะข้อความวิ่งผ่าน provider ของโมเดล (PDPA)

ติดตั้งเป็นของคุณเอง ปุ่มจะถาม LINE channel, Service Account และ calendar ของ Google และ key ของ AI ([ทีละขั้น](docs/deploy.th.md)):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension&root-directory=examples%2Fappointment-agent&project-name=clinic-appointment&repository-name=clinic-appointment&env=LINE_CHANNEL_SECRET,LINE_CHANNEL_ACCESS_TOKEN,GOOGLE_CLIENT_EMAIL,GOOGLE_PRIVATE_KEY,GOOGLE_CALENDAR_ID,CONFIG_SHEET_ID,AI_PROVIDER,AI_API_KEY&envDefaults=%7B%22CONFIG_SHEET_ID%22%3A%22demo%22%2C%22AI_PROVIDER%22%3A%22anthropic%22%7D&envDescription=LINE%20Messaging%20API%20credentials%2C%20Google%20service%20account%2C%20Google%20Calendar%20ID%2C%20shop-data%20Google%20Sheet%20ID%20%28or%20demo%29%2C%20and%20an%20AI%20key.%20AI_PROVIDER%20is%20anthropic%2C%20openai%20or%20gateway.&envLink=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension%2Fblob%2Fmain%2Fdocs%2Fconfiguration.md)

## ทำอะไรได้

1. **คุยรับนัดใน LINE** ลูกค้าเลือกบริการ หมอ/พนักงาน และเวลาจากการ์ด Flex ตรวจสรุปก่อนกดยืนยัน
2. **จองลง Google Calendar** อ่านเวลาว่างจาก event จริง กันจองซ้ำ และแยก calendar ต่อหมอ/พนักงานได้
3. **ตั้งค่าร้านจาก Google Sheet** ชื่อร้าน บริการ เวลาทำการ วันปิด และกฎเฉพาะร้าน แก้แล้วมีผลภายใน 1 นาที ไม่ต้อง deploy ใหม่
4. **ปิดตามวันหยุดนักขัตฤกษ์ไทยอัตโนมัติ** และตั้งวันปิด/เปิดพิเศษรายวันได้ในแท็บ `closures`
5. **เลือก AI ได้หลายเจ้า** ตั้ง `AI_PROVIDER` เป็น Anthropic · OpenAI · Vercel AI Gateway แล้วใส่ `AI_API_KEY` หรือใช้ ChatGPT subscription สำหรับเทสในเครื่อง

## เอกสาร

| หัวข้อ | เนื้อหา |
|---|---|
| [Environment variables และการเลือกโมเดล](docs/configuration.th.md) | secret ทุกตัว · `.env.local` · ลำดับการเลือก provider |
| [ตั้งค่า LINE](docs/line.th.md) | OA Manager · เปิดท่อด้วย cloudflared · Webhook URL · แก้ปัญหา |
| [ตั้งค่า Google Calendar](docs/google-calendar.th.md) | Service Account · แชร์ปฏิทิน · กติกาเวลาว่าง · แก้ปัญหา |
| [ตั้งค่าข้อมูลร้าน (Google Sheet)](docs/google-sheet.th.md) | template · แท็บ `settings` `services` `staff` `closures` · แก้ปัญหา |
| [Deploy ขึ้น Vercel](docs/deploy.th.md) | ปุ่ม Deploy · CLI · สิ่งที่ต้องทำหลัง deploy |

README นี้สรุปไว้สั้นๆ รายละเอียดครบอยู่ในเอกสารแต่ละหน้า (มีทั้งภาษาไทย `*.th.md` และภาษาอังกฤษ)

## สิ่งที่ต้องมี

| ต้องมี | ใช้ทำอะไร |
|---|---|
| Node.js **24.x** | รัน eve (Homebrew: `brew install node@24`) |
| LINE Official Account ที่เปิด Messaging API | ช่องทางคุยกับลูกค้า · ต้องมีเสมอ แม้เทสแค่ใน terminal |
| Google Cloud project + Service Account | อ่าน/เขียน Calendar และอ่าน Sheet |
| บัญชี ChatGPT หรือ API key ของโมเดล | เทสในเครื่องโดยไม่มี key ใช้ ChatGPT subscription ได้ |
| `cloudflared` | เปิดท่อให้ LINE ส่ง webhook เข้าเครื่อง (`brew install cloudflared`) |
| บัญชี Vercel | deploy |

## เริ่มใช้งาน

```bash
npm install
cp examples/appointment-agent/.env.example examples/appointment-agent/.env.local # ใส่ LINE_CHANNEL_SECRET และ LINE_CHANNEL_ACCESS_TOKEN
npm run dev                      # dev server ที่ http://127.0.0.1:2000
```

- **ครั้งแรกที่ไม่มี key ของโมเดล:** พิมพ์ `/login` ใน TUI → เลือก **ChatGPT Subscription** → login ในเบราว์เซอร์ แล้วคุยกับ agent ใน terminal ได้เลย eve reload เองเมื่อแก้ไฟล์ใน `examples/appointment-agent/agent/` หรือ `packages/`
- **คุยผ่าน LINE:** เปิดท่อด้วย `cloudflared tunnel --url http://localhost:2000` แล้วตั้ง Webhook URL เป็น `<URL>/eve/v1/line` ดู[ตั้งค่า LINE](docs/line.th.md)
- **จองลงปฏิทินจริง:** ใส่ `GOOGLE_CLIENT_EMAIL` `GOOGLE_PRIVATE_KEY` และ `GOOGLE_CALENDAR_ID` ดู[ตั้งค่า Google Calendar](docs/google-calendar.th.md) ถ้าไม่ใส่ agent ยังรันได้แต่จะบอกลูกค้าว่ายังตรวจสอบตารางไม่ได้
- **ข้อมูลร้านของคุณเอง:** ใส่ `CONFIG_SHEET_ID` ดู[ตั้งค่าข้อมูลร้าน](docs/google-sheet.th.md) ถ้าไม่ใส่จะใช้ "คลินิกทำหน้า" (คลินิกสมมติ)

## Environment variables

| ตัวแปร | จำเป็น | ใช้ทำอะไร |
|---|---|---|
| `LINE_CHANNEL_SECRET` · `LINE_CHANNEL_ACCESS_TOKEN` | ✅ | ตรวจลายเซ็น webhook และส่งข้อความตอบกลับ |
| `GOOGLE_CLIENT_EMAIL` · `GOOGLE_PRIVATE_KEY` · `GOOGLE_CALENDAR_ID` | แนะนำ | อ่านเวลาว่างและจองคิว |
| `CONFIG_SHEET_ID` | ไม่บังคับ | Google Sheet ข้อมูลร้าน เว้นว่างหรือ `demo` = ใช้คลินิกสมมติ (ปุ่ม Deploy กรอก `demo` ไว้ให้) |
| `AI_PROVIDER` · `AI_API_KEY` | ✅ ตอน deploy | `anthropic` · `openai` · `gateway` กับ key ของเจ้านั้น (`gateway` ใช้ได้หลายเจ้าด้วย key เดียว) |
| `AI_MODEL` | ไม่บังคับ | เปลี่ยนรุ่นโมเดล เช่น `claude-haiku-5.5` หรือ `anthropic/claude-sonnet-5` (gateway) |

ทุกค่าเป็น secret **ห้าม commit** วิธีหาค่าและลำดับการเลือกโมเดลอยู่ใน [docs/configuration.th.md](docs/configuration.th.md)

## คำสั่ง

| คำสั่ง | |
|---|---|
| `npm install` | ติดตั้ง dependency |
| `npm run dev` | dev server + TUI ที่ `http://127.0.0.1:2000` |
| `npm run typecheck` | build แพ็กเกจแล้วตรวจ type ทั้งหมดด้วย `tsc` |
| `npm test` | รัน unit test (คำนวณเวลาว่าง ไม่ต้องมี key) |
| `npm run build` | build `core` แล้ว build agent กับ extension ด้วย eve |
| `cd examples/appointment-agent && npx eve deploy --non-interactive --yes` | deploy ขึ้น Vercel ดู [docs/deploy.th.md](docs/deploy.th.md) |

## ใช้กับ eve agent ของคุณเอง

ผู้ช่วยรับนัดคือ eve extension [`@mintelligence/eve-appointment`](packages/eve) ติดตั้งแล้ว mount ด้วยไฟล์ใน `agent/extensions/`:

```bash
npm install @mintelligence/eve-appointment
```

```ts
// agent/extensions/appointment.ts
import appointment from "@mintelligence/eve-appointment";

export default appointment({
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    privateKey: process.env.GOOGLE_PRIVATE_KEY,
  },
  calendarId: process.env.GOOGLE_CALENDAR_ID,
  configSheetId: process.env.CONFIG_SHEET_ID,
});
```

agent จะได้ช่องทาง LINE ที่ `/eve/v1/line`, tool จองคิว 4 ตัว (`appointment__list_staff`, `appointment__get_available_slots`, `appointment__review_booking`, `appointment__book_appointment`) และคำสั่งขั้นตอนการจอง ค่าที่ตั้งได้ทั้งหมดอยู่ใน [packages/eve/README.md](packages/eve/README.md) ส่วนกฎการจองที่ไม่ผูกกับ eve หรือ LINE อยู่ใน [`@mintelligence/eve-appointment-core`](packages/core)

## โครงสร้างโปรเจกต์

```
packages/
├── core/                         # @mintelligence/eve-appointment-core: กฎการจอง ไม่ผูกกับ eve หรือ LINE
│   ├── src/
│   │   ├── settings.ts           # Google credentials, calendar ของร้าน และ Sheet ID ที่แอปส่งเข้ามา
│   │   ├── config.ts             # โหลดข้อมูลร้านจาก Sheet (cache 1 นาที) หรือค่าเริ่มต้น
│   │   ├── config-schema.ts      # รูปแบบข้อมูลร้าน ค่าเริ่มต้น และการตรวจ Sheet
│   │   ├── google.ts             # Service Account ที่ Calendar และ Sheets ใช้ร่วมกัน
│   │   ├── slots.ts              # คำนวณเวลาว่าง (ไม่เรียก network)
│   │   ├── calendar.ts           # client ของ Google Calendar
│   │   ├── staff.ts              # เลือกหมอ/พนักงานและ calendar ของคนนั้น
│   │   ├── holidays.ts           # ปฏิทินวันหยุด (cache 6 ชั่วโมง) + วันปิด/เปิดพิเศษ
│   │   └── booking.ts            # ตรวจการจองที่ review และ book ใช้ร่วมกัน
│   └── test/                     # unit test ที่ไม่ต้องใช้ network (npm test)
└── eve/                          # @mintelligence/eve-appointment: eve extension
    └── extension/
        ├── extension.ts          # ค่าที่ตั้งตอน mount
        ├── instructions/         # ขั้นตอนและกฎการจอง ข้อมูลร้าน และวันเวลาปัจจุบันทุก turn
        ├── channels/line.ts      # ช่องทาง LINE ผ่าน Chat SDK → webhook /eve/v1/line
        ├── tools/                # list_staff · get_available_slots · review_booking · book_appointment
        └── lib/*-flex.ts         # การ์ด LINE: เลือกคน / เลือกเวลา / สรุปการจอง
examples/
└── appointment-agent/            # agent ตัวอย่างที่ปุ่ม Deploy ติดตั้งให้ (root directory บน Vercel)
    ├── appointment.config.ts     # ค่าตั้งของ extension อ่านจาก environment variables
    └── agent/
        ├── agent.ts              # เลือกโมเดลจาก key ที่มี
        ├── instructions.md       # บทบาทและวิธีพูด
        ├── channels/eve.ts       # HTTP session API ของ eve + TUI
        └── extensions/appointment.ts  # mount extension ด้วย appointment.config.ts
docs/                             # คู่มือตั้งค่า (อังกฤษ *.md · ไทย *.th.md)
templates/
└── business-config-template.xlsx # template ข้อมูลร้านสำหรับอัปโหลดเป็น Google Sheet
```

## ข้อจำกัดที่ควรรู้

- **ใช้ข้อมูลสมมติเท่านั้น** ห้ามใส่ชื่อ เบอร์โทร หรือข้อมูลลูกค้าจริง เพราะข้อความวิ่งผ่าน provider ของโมเดล (PDPA)
- **State ของ Chat SDK อยู่ใน memory** หายเมื่อ restart ถ้าจะใช้ production ต้องเปลี่ยนเป็น durable state (Redis/Upstash) เพราะ LINE adapter เก็บ reply token และรายการ event ที่ทำแล้วไว้ใน state ถ้า instance ที่ตอบไม่เห็น reply token จะส่งด้วย Push API แทน (นับ quota)
- **รับทีละ 1 คิวต่อ calendar** event ใดๆ ที่ไม่ได้ตั้งเป็น Free ถือว่าเวลานั้นไม่ว่าง
- **ยกเลิก/เลื่อนนัดต้องแก้ใน calendar ของหมอ/พนักงาน** การแก้ใน calendar รวมไม่ sync กลับ
- ค่าใช้จ่ายโมเดลคิดตาม provider ที่ถูกเลือก

## เทคโนโลยีที่ใช้

[eve](https://eve.dev) · TypeScript · Node 24 · [Vercel Chat SDK](https://eve.dev/docs/channels/chat-sdk) + [`@mintelligence/chat-adapter-line`](https://github.com/mintelligence-dev/chat-adapter-line) · Google Calendar API · Google Sheets API · Vercel

## อ่านเพิ่ม

- [เอกสาร eve](https://eve.dev/docs)
- [ช่องทาง Chat SDK ของ eve](https://eve.dev/docs/channels/chat-sdk)
- [LINE Messaging API](https://developers.line.biz/en/docs/messaging-api/)
- [@mintelligence/chat-adapter-line](https://github.com/mintelligence-dev/chat-adapter-line)

## ร่วมพัฒนา

ยินดีรับ issue และ pull request ทั้งภาษาไทยและอังกฤษ ก่อนเปิด pull request ให้รัน `npm run typecheck`, `npm test` และ `npm run build` ให้ผ่าน ถ้าเป็นการเปลี่ยนแปลงใหญ่ให้เปิด issue คุยกันก่อน ห้าม commit key หรือ `.env.local` กติกาทั้งหมดอยู่ใน [CONTRIBUTING.md](CONTRIBUTING.md) อ่าน [Code of Conduct](CODE_OF_CONDUCT.md) และแจ้งช่องโหว่แบบส่วนตัวได้ตาม [SECURITY.md](SECURITY.md)

## ผู้ร่วมพัฒนา

- [Piito12](https://github.com/Piito12) (Sitthipong Wongpratum): ผู้เขียนผู้ช่วยนัดหมายตัวแรก
- ทีม M Intelligence

## สัญญาอนุญาต

[MIT](LICENSE) © 2026 M Intelligence
