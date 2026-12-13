# 🎡 Spin To Win — REAL MONEY (Server Version)

Ab ye demo nahi hai — **real paisa** wala version hai. Balance server par save hota hai, spin ka result server nikalta hai.

## Kaise chalaye (VS Code)

```bash
cd spin-to-win-real
npm install
node server.js
```

Browser me kholo: **http://localhost:4000** (Port 4000 is liye hai — Pointer X 3000 use karta hai)

Server band karo to `Ctrl+C` dabao.

## Pehle ye 2 cheezein karo — config.js me

`config.js` kholo aur bharo:

1. **ADMIN_PASSWORD** — `admin123` ko strong password se badlo
2. **PAYMENT** — apna asli naam, TnG number, DuitNow number, bank + account

```js
ADMIN_USERNAME: "admin",
ADMIN_PASSWORD: "TUMHARA_STRONG_PASSWORD",
PAYMENT: {
  name: "JIMMY",
  tngNumber: "012-3456789",
  duitnowNumber: "012-3456789",
  bank: "Maybank",
  bankAccount: "1234-5678-9012",
}
```

## Real paisa kaise chalta hai? (Manual — sab se asaan, Malaysia ke liye best)

Koi payment gateway / company nahi chahiye is method me:

### Deposit (user → tum)
1. User Register/Login karta hai
2. Deposit me amount dalta hai (min RM 1)
3. Tumhara TnG / DuitNow / Bank number screen par dikhta hai — user wahan paisa bhejta hai
4. User reference/receipt number dal ke Request bhejta hai
5. **Tum Admin Panel me apne TnG/bank me paisa CHECK karo, phir ✅ Approve dabao — tabhi us ka balance badhega**

### Spin
- Har spin RM 1, server se kat-ta hai
- Jeeto to RM 1 wapas + prize (RM 10/20/30/40/50) — server hi decide karta hai, user cheat nahi kar sakta

### Withdraw (tum → user)
1. User withdraw request bhejta hai (min RM 10, naam + TnG/bank number)
2. Balance turant hold ho jata hai
3. **Tum apne TnG/bank se us ko paisa bhejo, phir Admin Panel me ✅ Paid mark karo**
4. Reject karo to paisa user ko wapas mil jata hai

## Admin Panel
- Login: username `admin`, password jo `config.js` me rakha
- Wahan pending deposit/withdraw dikhte hain + saare users ke balance

## Files
- `server.js` — poora backend (login, spin, deposit, withdraw, admin)
- `config.js` — admin + tumhara payment number (YE BHARNA HAI)
- `public/index.html` / `app.js` / `style.css` — frontend
- `data/users.json` — users + balance (server banata hai)
- `data/transactions.json` — saari history

## Online kaise karein (dusre log khelein)?
Localhost sirf tumhare computer par chalta hai. Dusron ke liye:
- Render / Railway / VPS par deploy karo (`npm install` + `node server.js`), ya
- VS Code me test ke liye apne phone ko same WiFi par `http://TUMHARA-IP:3000` se kholo

## ⚠️ Zaroori — Legal
Malaysia me real-money gambling / spin-to-win ke liye license aur 18+ check zaroori ho sakta hai. Ye code learning / private friends ke liye hai — public launch se pehle legal advice lo. Automatic payment gateway (Billplz / ToyyibPay / Stripe) ke liye business registration + API keys chahiye — wo alag se lagta hai, batao to wo bhi laga dunga.
