// Spin To Win — REAL MONEY Server
// Node + Express. Balance SERVER par save hota hai (users.json),
// is liye user browser se balance edit nahi kar sakta.
// Spin ka result bhi SERVER nikalta hai.
//
// Chalane ke liye:
//   npm install
//   node server.js
//   Browser: http://localhost:3000
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const config = require("./config");

const app = express();
app.use(express.json());
const PUBLIC_DIR = path.join(__dirname, "public");
app.use(express.static(PUBLIC_DIR));
// / par seedha index.html do — taaki "Cannot GET /" kabhi na aaye
app.get("/", (req, res) => {
  const idx = path.join(PUBLIC_DIR, "index.html");
  if (!fs.existsSync(idx)) {
    return res.status(500).send(`
      <h1>public/index.html nahi mila!</h1>
      <p>Server folder: <b>${__dirname}</b></p>
      <p>Is folder ke ANDAR <b>public</b> naam ka folder hona chahiye, aur us ke andar <b>index.html, app.js, style.css</b> hone chahiye.</p>
      <p>Sahi structure ye hai:</p>
      <pre>
Spin to win/
  server.js
  config.js
  package.json
  public/
    index.html
    app.js
    style.css
      </pre>
      <p>Fix: Poora ZIP extract karo — sirf server.js copy karne se kaam nahi chalega, public folder bhi chahiye.</p>`);
  }
  res.sendFile(idx);
});
console.log("📁 Public folder:", PUBLIC_DIR, "— index.html hai?", fs.existsSync(path.join(PUBLIC_DIR, "index.html")));

const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const TX_FILE = path.join(DATA_DIR, "transactions.json");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]");
if (!fs.existsSync(TX_FILE)) fs.writeFileSync(TX_FILE, "[]");

const SEGMENTS = [
  { label: "RM 10", prize: 10 }, { label: "NO WIN", prize: 0 },
  { label: "RM 20", prize: 20 }, { label: "RM 10", prize: 10 },
  { label: "RM 30", prize: 30 }, { label: "NO WIN", prize: 0 },
  { label: "RM 40", prize: 40 }, { label: "RM 50", prize: 50 },
];

function loadUsers() { try { return JSON.parse(fs.readFileSync(USERS_FILE, "utf8")); } catch { return []; } }
function saveUsers(u) { fs.writeFileSync(USERS_FILE, JSON.stringify(u, null, 2)); }
function loadTx() { try { return JSON.parse(fs.readFileSync(TX_FILE, "utf8")); } catch { return []; } }
function saveTx(t) { fs.writeFileSync(TX_FILE, JSON.stringify(t, null, 2)); }
function hash(p) { return crypto.createHash("sha256").update(p).digest("hex"); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

// Admin user pehli dafa banao
(function ensureAdmin() {
  const users = loadUsers();
  if (!users.find(u => u.username === config.ADMIN_USERNAME)) {
    users.push({ username: config.ADMIN_USERNAME, password: hash(config.ADMIN_PASSWORD), balance: 0, isAdmin: true, totalSpins: 0, totalWon: 0, totalDeposited: 0, createdAt: new Date().toISOString() });
    saveUsers(users);
    console.log(`👑 Admin ban gaya: ${config.ADMIN_USERNAME} / (config.js wala password)`);
  }
})();

const sessions = new Map(); // token -> username
function auth(req, res, next) {
  const token = req.headers["authorization"];
  const username = sessions.get(token);
  if (!username) return res.status(401).json({ error: "Login karo pehle" });
  const user = loadUsers().find(u => u.username === username);
  if (!user) return res.status(401).json({ error: "User nahi mila" });
  req.user = user; req.username = username; next();
}
function adminOnly(req, res, next) {
  if (!req.user.isAdmin) return res.status(403).json({ error: "Sirf admin" });
  next();
}

// Public config — deposit instructions ke liye
app.get("/api/config", (req, res) => {
  res.json({ payment: config.PAYMENT, minDeposit: config.MIN_DEPOSIT, minWithdraw: config.MIN_WITHDRAW, spinCost: config.SPIN_COST });
});

app.post("/api/register", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password || username.length < 3 || password.length < 4)
    return res.status(400).json({ error: "Username min 3, password min 4 characters" });
  const users = loadUsers();
  if (users.find(u => u.username.toLowerCase() === String(username).toLowerCase()))
    return res.status(400).json({ error: "Ye username pehle se hai" });
  users.push({ username, password: hash(password), balance: 0, isAdmin: false, totalSpins: 0, totalWon: 0, totalDeposited: 0, createdAt: new Date().toISOString() });
  saveUsers(users);
  const token = uid() + uid();
  sessions.set(token, username);
  res.json({ ok: true, token, username, balance: 0, isAdmin: false });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  const users = loadUsers();
  const user = users.find(u => u.username.toLowerCase() === String(username || "").toLowerCase());
  if (!user || user.password !== hash(password || ""))
    return res.status(400).json({ error: "Username ya password galat hai" });
  const token = uid() + uid();
  sessions.set(token, user.username);
  res.json({ ok: true, token, username: user.username, balance: user.balance, isAdmin: !!user.isAdmin });
});

app.get("/api/me", auth, (req, res) => {
  const tx = loadTx().filter(t => t.username === req.username).slice(-50).reverse();
  res.json({ username: req.user.username, balance: req.user.balance, isAdmin: !!req.user.isAdmin, totalSpins: req.user.totalSpins, totalWon: req.user.totalWon, totalDeposited: req.user.totalDeposited, history: tx });
});

// ---- SPIN (server decides — cheating nahi ho sakti) ----
app.post("/api/spin", auth, (req, res) => {
  const users = loadUsers();
  const user = users.find(u => u.username === req.username);
  if (user.balance < config.SPIN_COST)
    return res.status(400).json({ error: `Balance kam hai! Pehle kam se kam RM ${config.SPIN_COST} deposit karo.` });

  user.balance -= config.SPIN_COST;
  user.totalSpins += 1;
  const winIndex = Math.floor(Math.random() * SEGMENTS.length);
  const prize = SEGMENTS[winIndex].prize;
  let totalReturn = 0;
  if (prize > 0) {
    totalReturn = config.SPIN_COST + prize; // RM 1 wapas + prize
    user.balance += totalReturn;
    user.totalWon += prize;
  }
  saveUsers(users);
  const tx = loadTx();
  tx.push({ id: uid(), username: req.username, type: prize > 0 ? "win" : "spin", amount: prize > 0 ? totalReturn : -config.SPIN_COST, text: prize > 0 ? `🎉 Spin WIN — Prize RM ${prize} + Stake RM 1 wapas` : `🎡 Spin — No Win (RM 1 gaya)`, status: "completed", time: new Date().toISOString() });
  saveTx(tx);
  res.json({ ok: true, winIndex, segment: SEGMENTS[winIndex], prize, totalReturn, balance: user.balance });
});

// ---- DEPOSIT REQUEST (manual — real paisa) ----
// User pehle TnG/DuitNow/Bank se paisa bhejta hai, phir yahan
// amount + reference number dalta hai. Admin apne TnG/bank me
// paisa check karke APPROVE karta hai, tabhi balance milta hai.
app.post("/api/deposit-request", auth, (req, res) => {
  const { amount, method, ref } = req.body || {};
  const amt = parseFloat(amount);
  if (isNaN(amt) || amt < config.MIN_DEPOSIT)
    return res.status(400).json({ error: `Minimum deposit RM ${config.MIN_DEPOSIT} hai` });
  if (!ref || String(ref).trim().length < 3)
    return res.status(400).json({ error: "Transaction reference / receipt number dalo (TnG ya bank se milta hai)" });
  const tx = loadTx();
  tx.push({ id: uid(), username: req.username, type: "deposit", amount: amt, text: `💰 Deposit request — ${method} — Ref: ${ref}`, method, ref, status: "pending", time: new Date().toISOString() });
  saveTx(tx);
  res.json({ ok: true, message: "Deposit request bhej di. Admin paisa check karke approve karega, phir balance milega." });
});

// ---- WITHDRAW REQUEST ----
app.post("/api/withdraw-request", auth, (req, res) => {
  const { amount, name, account, method } = req.body || {};
  const amt = parseFloat(amount);
  const users = loadUsers();
  const user = users.find(u => u.username === req.username);
  if (user.balance < config.MIN_WITHDRAW)
    return res.status(400).json({ error: `Withdraw ke liye balance kam se kam RM ${config.MIN_WITHDRAW} hona chahiye. Abhi RM ${user.balance.toFixed(2)} hai.` });
  if (isNaN(amt) || amt < config.MIN_WITHDRAW) return res.status(400).json({ error: `Minimum withdraw RM ${config.MIN_WITHDRAW} hai` });
  if (amt > user.balance) return res.status(400).json({ error: "Balance se zyada withdraw nahi kar sakte" });
  if (!name || !account) return res.status(400).json({ error: "Naam aur Bank / TnG number bharo" });
  // Paisa abhi hold kar lo taaki double withdraw na ho. Reject par wapas milega.
  user.balance -= amt; saveUsers(users);
  const tx = loadTx();
  tx.push({ id: uid(), username: req.username, type: "withdraw", amount: -amt, text: `🏦 Withdraw request — ${name} (${method} ${account})`, method, name, account, status: "pending", time: new Date().toISOString() });
  saveTx(tx);
  res.json({ ok: true, balance: user.balance, message: `Withdraw request RM ${amt.toFixed(2)} bhej di. Admin tumhare ${method} ${account} par paisa bhejega.` });
});

// ---- ADMIN ----
app.get("/api/admin/pending", auth, adminOnly, (req, res) => {
  const tx = loadTx().filter(t => t.status === "pending").reverse();
  const users = loadUsers().map(u => ({ username: u.username, balance: u.balance, totalDeposited: u.totalDeposited, totalWon: u.totalWon, totalSpins: u.totalSpins }));
  res.json({ pending: tx, users });
});

app.post("/api/admin/deposit-approve", auth, adminOnly, (req, res) => {
  const { id } = req.body || {};
  const tx = loadTx(); const t = tx.find(x => x.id === id && x.type === "deposit" && x.status === "pending");
  if (!t) return res.status(400).json({ error: "Request nahi mili" });
  const users = loadUsers(); const user = users.find(u => u.username === t.username);
  user.balance += t.amount; user.totalDeposited += t.amount; saveUsers(users);
  t.status = "approved"; saveTx(tx);
  res.json({ ok: true, message: `${t.username} ko RM ${t.amount} de diya` });
});

app.post("/api/admin/deposit-reject", auth, adminOnly, (req, res) => {
  const { id } = req.body || {};
  const tx = loadTx(); const t = tx.find(x => x.id === id && x.type === "deposit" && x.status === "pending");
  if (!t) return res.status(400).json({ error: "Request nahi mili" });
  t.status = "rejected"; saveTx(tx);
  res.json({ ok: true });
});

app.post("/api/admin/withdraw-paid", auth, adminOnly, (req, res) => {
  const { id } = req.body || {};
  const tx = loadTx(); const t = tx.find(x => x.id === id && x.type === "withdraw" && x.status === "pending");
  if (!t) return res.status(400).json({ error: "Request nahi mili" });
  // Admin ne bahar se (TnG/bank) paisa bhej diya — yahan sirf Paid mark karo
  t.status = "paid"; saveTx(tx);
  res.json({ ok: true, message: `${t.username} ki withdraw Paid mark kar di` });
});

app.post("/api/admin/withdraw-reject", auth, adminOnly, (req, res) => {
  const { id } = req.body || {};
  const tx = loadTx(); const t = tx.find(x => x.id === id && x.type === "withdraw" && x.status === "pending");
  if (!t) return res.status(400).json({ error: "Request nahi mili" });
  const users = loadUsers(); const user = users.find(u => u.username === t.username);
  user.balance += Math.abs(t.amount); saveUsers(users); // refund
  t.status = "rejected"; saveTx(tx);
  res.json({ ok: true, message: "Reject kar di, paisa user ko wapas kar diya" });
});

const server = app.listen(config.PORT, () => {
  console.log(`🎡 Spin To Win REAL server chal raha hai: http://localhost:${config.PORT}`);
  console.log(`👑 Admin login: ${config.ADMIN_USERNAME} / config.js wala password`);
  console.log(`💰 Deposit TnG par jayega: ${config.PAYMENT.name} — ${config.PAYMENT.tngNumber}`);
});
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log(`\n❌ PORT ${config.PORT} pehle se use ho raha hai!`);
    console.log(`   Koi purana server (Pointer X / Zipster / purana Spin server) abhi bhi chal raha hai.`);
    console.log(`   Fix: Saare Node band karo — Task Manager me saare node.exe End Task karo,`);
    console.log(`   ya VS Code ke saare terminal band karke dobara 'node server.js' chalao.\n`);
  } else {
    console.log("Server error:", err);
  }
  process.exit(1);
});
