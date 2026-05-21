# Proof of Concept: NestJS + Kafka + Redis + PostgreSQL (Sequelize)

โปรเจกต์นี้เป็นระบบจำลองการส่งแจ้งเตือน (Notification System POC) ในรูปแบบ Microservices แยกบริการออกเป็น **Producer** และ **Consumer** รันแยก Docker Container อย่างเป็นอิสระ โดยใช้ **k6** ในการทดสอบโหลดส่งคำสั่งผู้ใช้จำนวน 5,000 คนพร้อมกัน

---

## 🏗️ สถาปัตยกรรมระบบ (System Architecture)

1. **Load Test (k6)** -> สร้าง UUID แบบสุ่ม -> ส่ง HTTP POST `http://localhost:3000/notifications`
2. **Producer Service** -> รับข้อมูลจาก k6 -> ส่งข้อความไปยัง Kafka Topic `notification-topic`
3. **Kafka & Zookeeper** -> รับ/ส่งคิวข้อความแบบ Asynchronous
4. **Consumer Service** -> ดึงข้อความจากคิว:
   * เช็คความซ้ำซ้อนผ่าน **Redis** (`noti:sent:{userId}`)
   * หากยังไม่เคยส่ง -> บันทึกลง **PostgreSQL** (ผ่าน **Sequelize ORM** โดยตั้งค่า `userId` เป็น **Unique Constraint**)
   * เซฟสถานะกลับลง **Redis**
   * หากระบบล่ม (เช่น DB ล่ม) จะทำการ `throw error` เพื่อให้ Kafka ลองใหม่ (Retry)

---

## 🛠️ โครงสร้างโฟลเดอร์

* `docker-compose.yml`: รวมการสปินคอนเทนเนอร์ Kafka, Zookeeper, Redis, PostgreSQL, Producer และ Consumer
* `Makefile`: คำสั่งกลางในการทดสอบ ล้างฐานข้อมูล และควบคุมระบบ
* `k6-script.js`: สคริปต์ยิงโหลด 5,000 requests ด้วย 50 concurrent users
* `producer/`: โค้ดของ NestJS Producer + `Dockerfile`
* `consumer/`: โค้ดของ NestJS Consumer + `Dockerfile` + `Sequelize Model`

---

## 🚀 ลำดับและขั้นตอนการทดสอบ (Testing Workflow)

ทำตามขั้นตอนด้านล่างนี้ตามลำดับผ่าน **Global Makefile** ที่เตรียมไว้ให้:

### ขั้นตอนที่ 1: สตาร์ทระบบทั้งหมด (Docker Containers)
สั่งรันระบบและบิวด์อิมเมจของทั้งสองบริการขึ้นมา:
```bash
make up
```
*ระบบจะเปิด Zookeeper, Kafka, Redis, PostgreSQL และบิวด์คอมไพล์โปรเจกต์ NestJS ทั้ง Producer และ Consumer ขึ้นมาอัตโนมัติ*

---

### ขั้นตอนที่ 2: ตรวจสอบความพร้อมของระบบ
ดูสถานะคอนเทนเนอร์และตรวจสอบล๊อกเพื่อให้มั่นใจว่าแอปพลิเคชันเชื่อมต่อสำเร็จ:
```bash
# ดูสถานะคอนเทนเนอร์ทั้งหมด
make status

# ดู Logs แบบ Real-time
make logs
```
*ฝั่ง Consumer ควรจะรอรับข่าวสารจาก Kafka และเชื่อมต่อกับ Postgres และ Redis สำเร็จเรียบร้อย*

---

### ขั้นตอนที่ 3: รันการทดสอบโหลดผ่าน k6 (Load Testing)
สั่งรัน k6 เพื่อจำลองการส่งคำสั่ง 5,000 ข้อความ:
```bash
make run-test
```
*k6 จะทำการยิงโหลด Concurrent 50 คนแบบคู่ขนาน จนกว่าจะครบ 5,000 requests*

---

### ขั้นตอนที่ 4: ตรวจสอบความถูกต้องของข้อมูล
1. ฝั่ง **Consumer logs** จะแสดง Log การดึงข้อมูลและดำเนินการเขียน Postgres + Redis
2. เข้าไปตรวจสอบใน PostgreSQL ตาราง `Notifications` เพื่อดูว่าบันทึกรายชื่อได้ครบ 5,000 แถวจริงไหม
```bash
# เช็คจำนวนแถวใน Postgres ผ่าน command line
docker exec -t poc-postgres psql -U postgres -d poc_noti -c "SELECT COUNT(*) FROM \"Notifications\";"
```
3. เช็คสถานะใน Redis:
```bash
docker exec -t poc-redis redis-cli DBSIZE
```

---

### ขั้นตอนที่ 5: เริ่มการทดสอบรอบใหม่แบบคลีน (Fresh Test)
หากต้องการทดสอบอีกครั้งแบบเคลียร์ข้อมูลเป็น 0 ทั้งใน Postgres และ Redis โดยไม่ต้องการดาวน์ระบบหรือรีคอนเทนเนอร์:
```bash
make clear-db
```
*คำสั่งนี้จะทำการ `TRUNCATE` ตารางใน Postgres ให้ว่างเปล่า และสั่ง `FLUSHALL` ใน Redis เพื่อพร้อมสำหรับการยิงโหลดรอบใหม่ทันที! จากนั้นก็สามารถพิมพ์ `make run-test` เพื่อทดสอบใหม่ได้ทันที*

---

### ขั้นตอนที่ 6: ปิดบริการทั้งหมดและล้างทรัพยากร
เมื่อเสร็จสิ้นการทดสอบทั้งหมดและต้องการปิดระบบอย่างถาวร:
```bash
make down
```

---

## 📝 คำสั่งใน Makefile ทั้งหมด

| คำสั่ง | คำอธิบาย |
|--------|----------|
| `make up` | สตาร์ท Zookeeper, Kafka, Redis, Postgres, Producer และ Consumer ในโหมด Background |
| `make up-infra` | สตาร์ทเฉพาะบริการหลักที่ใช้เป็นฐานระบบ (Zookeeper, Kafka, Redis, Postgres) และไม่สตาร์ท Producer / Consumer (เหมาะสำหรับการรันบริการ NestJS บนเครื่องเครื่องโลคอลตัวเองเพื่อดีบั๊ก) |
| `make down` | ปิดบริการทั้งหมด ลบคอนเทนเนอร์ เน็ตเวิร์ค และโวลุ่มข้อมูล |
| `make build` | ทำการสั่ง Rebuild คอนเทนเนอร์ใหม่ |
| `make status` | ตรวจสอบสถานะการรันของทุกๆ Container |
| `make logs` | ดู Logs รวมของทุกๆ บริการแบบเรียลไทม์ |
| `make run-test` | สั่งเปิดระบบจำลอง k6 เพื่อรันโหลดเทส 5,000 ครั้ง |
| `make clear-db` | ล้างข้อมูลในตาราง PostgreSQL และแคชทั้งหมดใน Redis เพื่อทดสอบใหม่แบบสดใหม่ |

---

## 💻 ทางเลือก: การพัฒนา/รัน NestJS บนเครื่องโลคอล (Local Development Workflow)

หากคุณต้องการดีบั๊กโค้ด NestJS บนเครื่องของคุณโดยตรง (ไม่ต้องรันแอปใน Docker Container) สามารถทำได้ดังนี้ครับ:

### 1. สตาร์ทเฉพาะโครงสร้างพื้นฐานใน Docker
```bash
make up-infra
```
*คำสั่งนี้จะเปิดระบบฐานข้อมูล Redis, Postgres, Kafka และ Zookeeper เท่านั้น*

### 2. รัน Producer บนเครื่องตัวเอง (พอร์ต 3000)
เปิด Terminal ใหม่ย่อยที่โฟลเดอร์ `producer/` จากนั้นระบุตัวแปรสภาพแวดล้อมเพื่อต่อเข้ากับ Kafka โลคอล:
```bash
cd producer
npm install
npm run start:dev
```
*(ตัวแปรสภาพแวดล้อมจะใช้ค่าเริ่มต้นสำหรับ localhost คือ `localhost:9092` อัตโนมัติ)*

### 3. รัน Consumer บนเครื่องตัวเอง
เปิด Terminal ใหม่ย่อยที่โฟลเดอร์ `consumer/` จากนั้นกำหนดพอร์ต Postgres ให้ชี้ไปที่ `5433` (เนื่องจากใน `docker-compose` ได้แมปพอร์ตภายนอกเป็น `5433` เพื่อป้องกันพอร์ตซ้ำซ้อน):
```bash
cd consumer
npm install
# กำหนด Port ฐานข้อมูลเป็น 5433 เพื่อเชื่อมกับ Docker Postgres โลคอล
DB_PORT=5433 npm run start:dev
```
*เท่านี้คุณก็จะสามารถแก้ไขโค้ด NestJS และทำ Hot-reload บนเครื่องโลคอลได้ทันที โดยที่ยังสามารถเช็คคิวและทดสอบ k6 ผ่าน `make run-test` ได้ตามปกติครับ!*

