// ============================================================
// ⚠️ YE FILE BHARO — REAL PAISA IS PAR CHALEGA
// ============================================================
// 1. ADMIN — tumhara login (is se tum admin panel khologe,
//    deposit approve karoge, withdraw pay karoge)
module.exports = {
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD: "admin123", // <-- PEHLE HI CHANGE KARO, strong password rakho

  // 2. TUMHARA PAYMENT — TOUCH 'N GO ONLY
  //    Deposit aur Withdraw dono sirf Touch 'n Go se honge.
  //    Apna asli TnG number yahan likho.
  //    User ko deposit karte waqt yehi number dikhega.
  PAYMENT: {
    name: "JIMMY", // tumhara naam jo bank/TnG par hai
    tngNumber: "012-3456789", // <-- apna Touch 'n Go number
    duitnowNumber: "012-3456789", // <-- apna DuitNow number (aksar phone number hi hota hai)
    bank: "Maybank",
    bankAccount: "1234-5678-9012", // <-- apna bank account
    bankName: "JIMMY"
  },

  // 3. GAME RULES
  SPIN_COST: 1,       // har spin RM 1
  MIN_DEPOSIT: 1,     // min deposit RM 1
  MIN_WITHDRAW: 10,   // min withdraw RM 10
  // PORT 4000 is liye rakha hai — Pointer X 3000 use karta hai,
  // dono ek saath chalein to takraate nahi.
  PORT: 4000
};
