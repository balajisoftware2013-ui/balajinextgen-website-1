require('dotenv').config();
module.exports = {
  port: +process.env.PORT || 4000,
  dbUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  adminUser: process.env.ADMIN_USER || 'admin',
  adminPass: process.env.ADMIN_PASS || 'admin',
  commissionPct: +process.env.COMMISSION_PCT || 10,
  offerTimeoutSec: +process.env.OFFER_TIMEOUT_SEC || 15,
  searchRadiusM: +process.env.SEARCH_RADIUS_M || 3000,
  otpMode: process.env.OTP_MODE || 'dev',
  companyName: process.env.COMPANY_NAME || 'Braj Rides',
  supportEmail: process.env.SUPPORT_EMAIL || 'set SUPPORT_EMAIL in .env',
  supportPhone: process.env.SUPPORT_PHONE || 'set SUPPORT_PHONE in .env',
};
