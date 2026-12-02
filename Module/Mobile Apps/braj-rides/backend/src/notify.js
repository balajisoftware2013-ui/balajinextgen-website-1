// Single place for SMS / WhatsApp / push. Replace the bodies with MSG91, Gupshup,
// Meta WhatsApp Cloud API and Firebase Cloud Messaging calls when you have keys.
const cfg = require('./config');
async function sms(phone, text) {
  console.log(`[SMS -> ${phone}] ${text}`);
}
async function whatsapp(phone, text) {
  console.log(`[WA  -> ${phone}] ${text}`);
}
async function sendOtp(phone, code) {
  if (cfg.otpMode === 'dev') return console.log(`[OTP ${phone}] ${code}`);
  // Bilingual so it works for most users. India requires an approved DLT template: register exactly this text with your SMS provider.
  await sms(phone, `Your Braj Rides code is ${code}. Valid for 5 minutes. / आपका ब्रज राइड्स कोड ${code} है। 5 मिनट तक मान्य।`);
}
module.exports = { sms, whatsapp, sendOtp };
