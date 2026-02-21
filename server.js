const express = require("express");
const path = require("path");
const bcrypt = require("bcrypt");
const http = require("http");
const { Server } = require("socket.io");
const Database = require("better-sqlite3");
const fs = require("fs");

const app = express();
const PUBLIC_DIR = path.join(__dirname, "public");

app.use(express.json());
app.use(express.static(PUBLIC_DIR));

console.log("📁 Public folder:", PUBLIC_DIR);

// ✅ قاعدة البيانات
const db = new Database("chat.db");

// ✅ اقرأ schema.sql وطبّقه
const schemaPath = path.join(__dirname, "schema.sql");
const schemaSql = fs.readFileSync(schemaPath, "utf8");
db.exec(schemaSql);

// ✅ جهّز غرفة general (إذا سكيما عندك فيها rooms)
try {
  db.prepare(`INSERT OR IGNORE INTO rooms (name) VALUES (?)`).run("general");
} catch (e) {
  // إذا ما عندك rooms بالسكيما، تجاهل
}

/* ===========================
   API Register (يستخدم جدول users)
   - يفترض جدول users فيه: email, password_hash
=========================== */
app.post("/api/register", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "الرجاء تعبئة جميع الحقول ❌" });
  }

  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) {
    return res.status(400).json({ message: "الحساب موجود بالفعل ❌" });
  }

  const hash = await bcrypt.hash(password, 10);

  db.prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
    .run(email, hash);

  return res.json({ message: "تم إنشاء الحساب ✅" });
});

/* ===========================
   API Login
=========================== */
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  const user = db.prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email);
  if (!user) {
    return res.status(401).json({ ok: false, message: "بيانات الدخول غير صحيحة ❌" });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (ok) {
    return res.json({ ok: true, message: "تم تسجيل الدخول ✅" });
  }

  return res.status(401).json({ ok: false, message: "بيانات الدخول غير صحيحة ❌" });
});

/* ===========================
   Socket.IO (شات لحظي)
   (حالياً يبث فقط. تخزين الرسائل نضيفه بعد ما نتأكد من جدول messages عندك)
=========================== */
const server = http.createServer(app);
const io = new Server(server);

io.on("connection", (socket) => {
  console.log("🟢 connected:", socket.id);

  socket.on("chat:message", (payload) => {
    io.emit("chat:message", payload);
  });

  socket.on("disconnect", () => {
    console.log("🔴 disconnected:", socket.id);
  });
});

/* ===========================
   Fallback
=========================== */
app.use((req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});