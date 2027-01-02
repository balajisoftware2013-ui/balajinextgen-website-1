'use strict';
// Offline interface localization. English keys remain the canonical application data.
const LANGUAGES={en:{label:'English',locale:'en-IN'},bn:{label:'বাংলা',locale:'bn-IN'},hi:{label:'हिन्दी',locale:'hi-IN'}};
const TRANSLATIONS=new Map();
const TRANSLATION_ROWS=`Referrals|রেফারেল|रेफ़रल
Join as a InvenNex Partner|InvenNex পার্টনার হিসেবে যোগ দিন|InvenNex पार्टनर बनें
Adult students and professionals can apply for part-time stock counting. Work is assigned after verification.|প্রাপ্তবয়স্ক শিক্ষার্থী ও পেশাজীবীরা পার্ট-টাইম স্টক গণনার জন্য আবেদন করতে পারেন। যাচাইয়ের পরে কাজ বরাদ্দ হয়।|वयस्क छात्र और पेशेवर पार्ट-टाइम स्टॉक गिनती के लिए आवेदन कर सकते हैं। सत्यापन के बाद काम आवंटित होता है।
Applicant category|আবেদনকারীর ধরন|आवेदक श्रेणी
Select category|ধরন বেছে নিন|श्रेणी चुनें
Student|শিক্ষার্থী|छात्र
Professional|পেশাজীবী|पेशेवर
Other|অন্যান্য|अन्य
Preferred work type|পছন্দের কাজের ধরন|पसंदीदा कार्य प्रकार
Part-time|পার্ট-টাইম|पार्ट-टाइम
Full-time|ফুল-টাইম|फुल-टाइम
Flexible|নমনীয় সময়|लचीला समय
Available days / hours (optional)|উপলব্ধ দিন / সময় (ঐচ্ছিক)|उपलब्ध दिन / घंटे (वैकल्पिक)
Referral code (optional)|রেফারেল কোড (ঐচ্ছিক)|रेफ़रल कोड (वैकल्पिक)
I confirm I am at least 18 years old.|আমি নিশ্চিত করছি যে আমার বয়স অন্তত ১৮ বছর।|मैं पुष्टि करता/करती हूँ कि मेरी आयु कम से कम 18 वर्ष है।
₹300 referral reward is conditional on verified work over 30 days and admin approval. No joining fee or guaranteed work.|৩০ দিনের যাচাইকৃত কাজ ও অ্যাডমিনের অনুমোদন সাপেক্ষে ₹৩০০ রেফারেল পুরস্কার। যোগদান ফি বা নিশ্চিত কাজ নেই।|₹300 रेफ़रल पुरस्कार 30 दिन के सत्यापित कार्य और एडमिन अनुमोदन पर निर्भर है। कोई जॉइनिंग शुल्क या निश्चित काम नहीं।
Join & earn — part-time work|যোগ দিন ও উপার্জন করুন — পার্ট-টাইম কাজ|जुड़ें और कमाएँ — पार्ट-टाइम काम
Invite & earn ₹300|আমন্ত্রণ জানান ও ₹৩০০ উপার্জন করুন|आमंत्रित करें और ₹300 कमाएँ
Review referrals|রেফারেল পর্যালোচনা|रेफ़रल की समीक्षा
Work preferences|কাজের পছন্দ|कार्य प्राथमिकता
Edit preferences|পছন্দ পরিবর্তন|प्राथमिकता बदलें
Referral earnings|রেফারেল আয়|रेफ़रल कमाई
Referral rewards|রেফারেল পুরস্কার|रेफ़रल पुरस्कार
Review eligible referral rewards and prevent duplicate credits.|যোগ্য রেফারেল পুরস্কার যাচাই করুন ও দ্বৈত ক্রেডিট আটকান।|पात्र रेफ़रल पुरस्कार जाँचें और दोहरी क्रेडिट रोकें।
Total referrals|মোট রেফারেল|कुल रेफ़रल
Ready for review|পর্যালোচনার জন্য প্রস্তুত|समीक्षा के लिए तैयार
Referral policy|রেফারেল নীতি|रेफ़रल नीति
Referral review|রেফারেল পর্যালোচনা|रेफ़रल समीक्षा
Referrer|আমন্ত্রণকারী|आमंत्रणकर्ता
Referred partner|আমন্ত্রিত পার্টনার|आमंत्रित पार्टनर
Paid visits|পরিশোধিত ভিজিট|भुगतान किए गए विज़िट
Work span|কাজের সময়কাল|कार्य अवधि
Approve ₹300|₹৩০০ অনুমোদন করুন|₹300 अनुमोदित करें
Review referral reward|রেফারেল পুরস্কার পর্যালোচনা|रेफ़रल पुरस्कार की समीक्षा
Review remarks|পর্যালোচনার মন্তব্য|समीक्षा टिप्पणी
Your referral code|আপনার রেফারেল কোড|आपका रेफ़रल कोड
Copy referral link|রেফারেল লিংক কপি করুন|रेफ़रल लिंक कॉपी करें
Share invitation|আমন্ত্রণ শেয়ার করুন|आमंत्रण साझा करें
Referral link copied|রেফারেল লিংক কপি হয়েছে|रेफ़रल लिंक कॉपी हो गया
Your referral code becomes available after manager and fleet coach verification.|ম্যানেজার ও ফ্লিট কোচের যাচাইয়ের পরে রেফারেল কোড পাওয়া যাবে।|मैनेजर और फ्लीट कोच के सत्यापन के बाद रेफ़रल कोड मिलेगा।
Refer adult students and professionals for stock counting.|স্টক গণনার জন্য প্রাপ্তবয়স্ক শিক্ষার্থী ও পেশাজীবীদের আমন্ত্রণ জানান।|स्टॉक गिनती के लिए वयस्क छात्रों और पेशेवरों को आमंत्रित करें।
One-time ₹300 reward after the referred partner completes qualifying paid visits at least 30 days apart. Both accounts must be active and verified. Super Admin must approve.|আমন্ত্রিত পার্টনার অন্তত ৩০ দিনের ব্যবধানে যোগ্য পরিশোধিত ভিজিট সম্পন্ন করলে একবার ₹৩০০ পুরস্কার। উভয় অ্যাকাউন্ট সক্রিয় ও যাচাইকৃত হতে হবে এবং সুপার অ্যাডমিন অনুমোদন করবেন।|आमंत्रित पार्टनर के कम से कम 30 दिन के अंतर पर पात्र भुगतान किए गए विज़िट पूरे करने के बाद एक बार ₹300 पुरस्कार। दोनों खाते सक्रिय और सत्यापित हों तथा सुपर एडमिन अनुमोदन करे।
No reward for sign-up alone. One referrer per new partner. No self-referrals, duplicate accounts or guaranteed assignments.|শুধু নিবন্ধনের জন্য পুরস্কার নেই। নতুন পার্টনারের জন্য একজন আমন্ত্রণকারী। নিজের রেফারেল, ডুপ্লিকেট অ্যাকাউন্ট বা নিশ্চিত কাজ নয়।|केवल साइन-अप पर पुरस्कार नहीं। हर नए पार्टनर के लिए एक आमंत्रणकर्ता। स्व-रेफ़रल, डुप्लिकेट खाते या निश्चित काम नहीं।
Your referrals|আপনার রেফারেল|आपके रेफ़रल
Partner ID|পার্টনার আইডি|पार्टनर आईडी
Joined|যোগদানের তারিখ|शामिल हुए
Eligible on|যোগ্যতার তারিখ|पात्रता दिनांक
Awaiting first paid visit|প্রথম পরিশোধিত ভিজিটের অপেক্ষায়|प्रथम भुगतान किए गए विज़िट की प्रतीक्षा
Awaiting active verified accounts|সক্রিয় যাচাইকৃত অ্যাকাউন্টের অপেক্ষায়|सक्रिय सत्यापित खातों की प्रतीक्षा
30-day work period in progress|৩০ দিনের কাজের সময়কাল চলছে|30 दिन की कार्य अवधि जारी
Awaiting later paid visit|পরবর্তী পরিশোধিত ভিজিটের অপেক্ষায়|बाद के भुगतान किए गए विज़िट की प्रतीक्षा
Reward credited|পুরস্কার জমা হয়েছে|पुरस्कार क्रेडिट हुआ
Referral rejected|রেফারেল প্রত্যাখ্যাত|रेफ़रल अस्वीकृत
Confirm you are at least 18 years old|বয়স অন্তত ১৮ বছর নিশ্চিত করুন|कम से कम 18 वर्ष की आयु की पुष्टि करें
Select your applicant category|আবেদনকারীর ধরন বেছে নিন|आवेदक श्रेणी चुनें
Select a work preference|কাজের পছন্দ বেছে নিন|कार्य प्राथमिकता चुनें
Invalid or inactive referral code|অবৈধ বা নিষ্ক্রিয় রেফারেল কোড|अमान्य या निष्क्रिय रेफ़रल कोड
Referral is not eligible for approval|রেফারেল অনুমোদনের যোগ্য নয়|रेफ़रल अनुमोदन के योग्य नहीं
Referral already reviewed|রেফারেল আগেই পর্যালোচনা করা হয়েছে|रेफ़रल पहले ही समीक्षित है
Watch demo video|ডেমো ভিডিও দেখুন|डेमो वीडियो देखें
Home|হোম|होम
Clients|ক্লায়েন্ট|ग्राहक
Inventory|স্টক ব্যবস্থাপনা|स्टॉक प्रबंधन
Jobs|কাজ|कार्य
Staff|কর্মী|कर्मचारी
Fleet monitor|ফ্লিট পর্যবেক্ষণ|फ्लीट निगरानी
Dispatch|ডিসপ্যাচ|डिस्पैच
Returning staff|ফিরছেন এমন কর্মী|लौट रहे कर्मचारी
Payments|পেমেন্ট|भुगतान
Requests|অনুরোধ|अनुरोध
Reviews|পর্যালোচনা|समीक्षा
Support|সহায়তা|सहायता
Notifications|বিজ্ঞপ্তি|सूचनाएँ
Resources|প্রশিক্ষণ সামগ্রী|प्रशिक्षण सामग्री
Settings|সেটিংস|सेटिंग्स
Audit|অডিট|ऑडिट
Visits|ভিজিট|दौरे
Profile|প্রোফাইল|प्रोफ़ाइल
ID Card|পরিচয়পত্র|पहचान पत्र
ID card|পরিচয়পত্র|पहचान पत्र
Wallet|ওয়ালেট|वॉलेट
Super Admin|প্রধান প্রশাসক|मुख्य प्रशासक
Owner / Client|মালিক / ক্লায়েন্ট|मालिक / ग्राहक
Field Staff|মাঠকর্মী|फील्ड कर्मचारी
Field staff|মাঠকর্মী|फील्ड कर्मचारी
Fleet Coach|ফ্লিট কোচ|फ्लीट कोच
Approval Authority|অনুমোদনকারী কর্মকর্তা|अनुमोदन अधिकारी
Admin|প্রশাসক|प्रशासक
Owner|মালিক|मालिक
Coach|কোচ|कोच
Approver|অনুমোদনকারী|अनुमोदक
Language|ভাষা|भाषा
Display language|প্রদর্শনের ভাষা|प्रदर्शन भाषा
English (Primary)|ইংরেজি (প্রধান)|अंग्रेज़ी (प्राथमिक)
Theme|থিম|थीम
Appearance|চেহারা ও থিম|रूप और थीम
Logout|লগ আউট|लॉग आउट
Sign in|লগ ইন|लॉग इन
Join the field team|মাঠকর্মী দলে যোগ দিন|फील्ड टीम से जुड़ें
Create staff account|কর্মীর অ্যাকাউন্ট তৈরি করুন|कर्मचारी खाता बनाएँ
Apply as field staff|মাঠকর্মী হিসেবে আবেদন করুন|फील्ड कर्मचारी के रूप में आवेदन करें
Back to sign in|লগ ইন-এ ফিরে যান|लॉग इन पर लौटें
Full name|সম্পূর্ণ নাম|पूरा नाम
Email address|ইমেইল ঠিকানা|ईमेल पता
Email|ইমেইল|ईमेल
Password|পাসওয়ার্ড|पासवर्ड
Demo workspace|ডেমো কর্মক্ষেত্র|डेमो कार्यक्षेत्र
Local demo workspace|স্থানীয় ডেমো কর্মক্ষেত্র|स्थानीय डेमो कार्यक्षेत्र
Local workspace|স্থানীয় কর্মক্ষেত্র|स्थानीय कार्यक्षेत्र
Count Smart. Verify Better.|স্মার্ট গণনা। উন্নত যাচাই।|स्मार्ट गिनती। बेहतर सत्यापन।
Physical inventory, trusted field teams and an accountable approval workflow — across your shops, warehouses and businesses.|আপনার দোকান, গুদাম ও ব্যবসার জন্য ফিজিক্যাল স্টক, নির্ভরযোগ্য কর্মীদল ও স্বচ্ছ অনুমোদন ব্যবস্থা।|आपकी दुकानों, गोदामों और व्यवसायों के लिए भौतिक स्टॉक, विश्वसनीय फील्ड टीम और जवाबदेह अनुमोदन प्रक्रिया।
Book stock • Field verification • Owner approval • Staff earnings|বইয়ের স্টক • মাঠ পর্যায়ে যাচাই • মালিকের অনুমোদন • কর্মীর আয়|बही स्टॉक • फील्ड सत्यापन • मालिक की मंजूरी • कर्मचारी आय
Use your assigned account to access the workspace.|আপনার নির্ধারিত অ্যাকাউন্ট দিয়ে লগ ইন করুন।|अपने निर्धारित खाते से लॉग इन करें।
Apply to become a physical stock associate.|ফিজিক্যাল স্টক সহযোগী হতে আবেদন করুন।|भौतिक स्टॉक सहयोगी बनने के लिए आवेदन करें।
Sample data only. Do not upload real identity or bank details.|শুধু নমুনা তথ্য। আসল পরিচয় বা ব্যাংকের তথ্য আপলোড করবেন না।|केवल नमूना डेटा। वास्तविक पहचान या बैंक विवरण अपलोड न करें।
I accept workplace conduct, privacy and verification terms.|আমি কর্মক্ষেত্রের আচরণ, গোপনীয়তা ও যাচাইয়ের শর্ত মেনে নিচ্ছি।|मैं कार्यस्थल आचरण, गोपनीयता और सत्यापन की शर्तें स्वीकार करता/करती हूँ।
I consent to verification and workplace terms.|আমি যাচাই ও কর্মক্ষেত্রের শর্তে সম্মতি দিচ্ছি।|मैं सत्यापन और कार्यस्थल की शर्तों से सहमत हूँ।
I accept the quoted scope, workplace conduct, review and payment terms.|আমি প্রস্তাবিত কাজ, আচরণ, পর্যালোচনা ও পেমেন্টের শর্ত মেনে নিচ্ছি।|मैं प्रस्तावित कार्य, आचरण, समीक्षा और भुगतान की शर्तें स्वीकार करता/करती हूँ।
Stock operations overview|স্টক কার্যক্রমের সারসংক্ষেপ|स्टॉक संचालन का अवलोकन
Manage client operations, field verification and payment settlements.|ক্লায়েন্টের কাজ, স্টক যাচাই ও পেমেন্ট পরিচালনা করুন।|ग्राहक संचालन, स्टॉक सत्यापन और भुगतान निपटान प्रबंधित करें।
Manage visits, count stock, submit evidence and track cleared earnings.|ভিজিট পরিচালনা, স্টক গণনা, প্রমাণ জমা ও নিশ্চিত আয় দেখুন।|दौरे प्रबंधित करें, स्टॉक गिनें, प्रमाण जमा करें और स्वीकृत आय देखें।
Monitor book stock, request physical counts and verify differences.|বইয়ের স্টক দেখুন, গণনার অনুরোধ করুন ও পার্থক্য যাচাই করুন।|बही स्टॉक देखें, भौतिक गणना माँगें और अंतर सत्यापित करें।
Welcome|স্বাগতম|स्वागत
Quick actions|দ্রুত কাজ|त्वरित कार्रवाइयाँ
Recent jobs|সাম্প্রতিক কাজ|हाल के कार्य
Your assigned visits|আপনার নির্ধারিত ভিজিট|आपके निर्धारित दौरे
Latest updates|সাম্প্রতিক আপডেট|नवीनतम अपडेट
Approved counts|অনুমোদিত গণনা|स्वीकृत गणना
Approved visits|অনুমোদিত ভিজিট|स्वीकृत दौरे
Assigned visits|নির্ধারিত ভিজিট|निर्धारित दौरे
Completed visits|সম্পন্ন ভিজিট|पूर्ण दौरे
Book stock value|বইয়ের স্টকের মূল্য|बही स्टॉक मूल्य
Book value|বইয়ের মূল্য|बही मूल्य
Available balance|উপলব্ধ ব্যালেন্স|उपलब्ध शेष
Cleared earnings|নিশ্চিত আয়|स्वीकृत आय
Pending review|পর্যালোচনা বাকি|समीक्षा लंबित
Pending reviews|পর্যালোচনা বাকি|समीक्षाएँ लंबित
Open tickets|খোলা টিকিট|खुले टिकट
Client receipts|ক্লায়েন্ট থেকে প্রাপ্তি|ग्राहक से प्राप्ति
Paid to staff|কর্মীকে পরিশোধ|कर्मचारी को भुगतान
Pending withdrawal|উত্তোলন বাকি|निकासी लंबित
Withdrawals pending|উত্তোলন বাকি|निकासी लंबित
Received|প্রাপ্ত|प्राप्त
Active|সক্রিয়|सक्रिय
Hold|স্থগিত|स्थगित
Blocked|অবরুদ্ধ|अवरुद्ध
Hold / blocked|স্থগিত / অবরুদ্ধ|स्थगित / अवरुद्ध
Requested|অনুরোধ করা হয়েছে|अनुरोधित
Quoted|দর প্রস্তাবিত|कोटेशन भेजा
Accepted|গৃহীত|स्वीकृत
Assigned|নির্ধারিত|आवंटित
In progress|চলছে|कार्य जारी
Submitted|জমা হয়েছে|जमा किया
Verified|যাচাইকৃত|सत्यापित
Not verified|যাচাই হয়নি|असत्यापित
Approved|অনুমোদিত|अनुमोदित
Rejected|প্রত্যাখ্যাত|अस्वीकृत
Recount|পুনর্গণনা|दोबारा गणना
Paid|পরিশোধিত|भुगतान किया
Closed|বন্ধ|बंद
Open|খোলা|खुला
Available|উপলব্ধ|उपलब्ध
Unavailable|অনুপলব্ধ|अनुपलब्ध
Free|ফাঁকা|खाली
En route|পথে|रास्ते में
At site|কর্মস্থলে|कार्यस्थल पर
Returning|ফিরছেন|लौट रहे हैं
Unassigned|কর্মী নির্ধারিত নয়|आवंटन बाकी
Unassigned client visits|অনির্ধারিত ক্লায়েন্ট ভিজিট|अनावंटित ग्राहक दौरे
All|সব|सभी
All staff|সমস্ত কর্মী|सभी कर्मचारी
All statuses|সমস্ত স্ট্যাটাস|सभी स्थितियाँ
All dispatch|সমস্ত ডিসপ্যাচ|सभी डिस्पैच
ONLINE|অনলাইন|ऑनलाइन
OFFLINE|অফলাইন|ऑफलाइन
Online|অনলাইন|ऑनलाइन
Offline|অফলাইন|ऑफलाइन
Total staff|মোট কর্মী|कुल कर्मचारी
On visit|ভিজিটে|दौरे पर
Work availability|কাজের উপলব্ধতা|कार्य उपलब्धता
Available for new jobs|নতুন কাজের জন্য উপলব্ধ|नए कार्यों के लिए उपलब्ध
Unavailable for new jobs|নতুন কাজের জন্য অনুপলব্ধ|नए कार्यों के लिए अनुपलब्ध
Go available|উপলব্ধ হোন|उपलब्ध हों
Personal / unavailable|ব্যক্তিগত / অনুপলব্ধ|व्यक्तिगत / अनुपलब्ध
Finish trip|যাত্রা শেষ করুন|यात्रा समाप्त करें
Travel|যাতায়াত|यात्रा
Travel mode|যাতায়াতের মাধ্যম|यात्रा का साधन
Bike|বাইক|बाइक
E-cycle|ই-সাইকেল|ई-साइकिल
Cycle|সাইকেল|साइकिल
Walking|হেঁটে|पैदल
Public transport|গণপরিবহন|सार्वजनिक परिवहन
Car|গাড়ি|कार
Other|অন্যান্য|अन्य
Not specified|উল্লেখ নেই|निर्दिष्ट नहीं
Field dispatch|মাঠকর্মী ডিসপ্যাচ|फील्ड डिस्पैच
Internal operations · Balaji NextGen Solutions only|অভ্যন্তরীণ কার্যক্রম · শুধুমাত্র Balaji NextGen Solutions|आंतरिक संचालन · केवल Balaji NextGen Solutions
Accepted client jobs awaiting assignment|গৃহীত কাজ, কর্মী বরাদ্দ বাকি|स्वीकृत कार्य, आवंटन बाकी
View unassigned|অনির্ধারিত কাজ দেখুন|अनावंटित कार्य देखें
View staff|কর্মী দেখুন|कर्मचारी देखें
View staff ID|কর্মীর আইডি দেখুন|कर्मचारी आईडी देखें
Staff detail|কর্মীর বিস্তারিত|कर्मचारी विवरण
Staff name|কর্মীর নাম|कर्मचारी नाम
Staff ID|কর্মী আইডি|कर्मचारी आईडी
Staff member|কর্মী|कर्मचारी
Connection|সংযোগ|कनेक्शन
Account|অ্যাকাউন্ট|खाता
Account status|অ্যাকাউন্টের অবস্থা|खाते की स्थिति
Work stage|কাজের পর্যায়|कार्य चरण
Stage / ETA|পর্যায় / আনুমানিক সময়|चरण / अनुमानित समय
Stage|পর্যায়|चरण
Availability|উপলব্ধতা|उपलब्धता
Client / visit|ক্লায়েন্ট / ভিজিট|ग्राहक / दौरा
Client / workplace|ক্লায়েন্ট / কর্মস্থল|ग्राहक / कार्यस्थल
Client|ক্লায়েন্ট|ग्राहक
Workplace|কর্মস্থল|कार्यस्थल
No current client|বর্তমান ক্লায়েন্ট নেই|वर्तमान ग्राहक नहीं
Last activity|শেষ কার্যকলাপ|अंतिम गतिविधि
Last updated|শেষ আপডেট|अंतिम अपडेट
Updated|আপডেট|अपडेट
Phone|ফোন|फ़ोन
Phone not provided|ফোন দেওয়া হয়নি|फ़ोन उपलब्ध नहीं
Return ETA|ফেরার আনুমানিক সময়|लौटने का अनुमानित समय
Return overdue|ফেরার সময় পেরিয়েছে|लौटने में देरी
Return due now|এখন ফেরার সময়|लौटने का समय अभी
ETA not set|আনুমানিক সময় নির্ধারিত নয়|अनुमानित समय तय नहीं
Expected return|প্রত্যাশিত ফেরার সময়|अपेक्षित वापसी
Expected finish|প্রত্যাশিত সমাপ্তি|अपेक्षित समाप्ति
Stage started|পর্যায় শুরু|चरण शुरू
Staff estimate|কর্মীর অনুমান|कर्मचारी का अनुमान
Dispatcher-confirmed estimate|ডিসপ্যাচার নিশ্চিত অনুমান|डिस्पैचर द्वारा पुष्टि किया अनुमान
No estimate supplied|অনুমান দেওয়া হয়নি|अनुमान नहीं दिया
On time|সময়মতো|समय पर
Overdue|সময় পেরিয়েছে|विलंबित
Due now|এখন সময়|समय अभी
Not set|নির্ধারিত নয়|तय नहीं
Update ETA|সময়ের অনুমান আপডেট|अनुमानित समय अपडेट
Update estimate|অনুমান আপডেট করুন|अनुमान अपडेट करें
Record revised ETA|সংশোধিত সময় রেকর্ড|संशोधित समय दर्ज करें
Record revised return estimate|সংশোধিত ফেরার সময় রেকর্ড|संशोधित वापसी समय दर्ज करें
Staff-confirmed minutes remaining|কর্মীর নিশ্চিত করা অবশিষ্ট মিনিট|कर्मचारी द्वारा पुष्टि किए शेष मिनट
Returning from client|ক্লায়েন্ট থেকে ফিরছেন|ग्राहक से लौट रहे हैं
Estimated minutes until trip is finished (optional)|যাত্রা শেষ হতে আনুমানিক মিনিট (ঐচ্ছিক)|यात्रा समाप्त होने तक अनुमानित मिनट (वैकल्पिक)
Confirm returning|ফেরার অবস্থা নিশ্চিত করুন|वापसी की पुष्टि करें
Save ETA|আনুমানিক সময় সংরক্ষণ|अनुमानित समय सहेजें
Search name, code or client|নাম, কোড বা ক্লায়েন্ট খুঁজুন|नाम, कोड या ग्राहक खोजें
Search staff, code or client|কর্মী, কোড বা ক্লায়েন্ট খুঁজুন|कर्मचारी, कोड या ग्राहक खोजें
Search staff|কর্মী খুঁজুন|कर्मचारी खोजें
Search name, SKU, location|নাম, SKU বা অবস্থান খুঁজুন|नाम, SKU या स्थान खोजें
Search|খুঁজুন|खोजें
Display mode|প্রদর্শনের ধরন|प्रदर्शन प्रकार
Page size|পৃষ্ঠা আকার|पृष्ठ आकार
Cards|কার্ড|कार्ड
Grid|গ্রিড|ग्रिड
Table|টেবিল|तालिका
Page|পৃষ্ঠা|पृष्ठ
per page|প্রতি পৃষ্ঠায়|प्रति पृष्ठ
First|প্রথম|पहला
Last|শেষ|अंतिम
Prev|আগের|पिछला
Next|পরবর্তী|अगला
Previous staff|আগের কর্মী|पिछला कर्मचारी
Next staff|পরবর্তী কর্মী|अगला कर्मचारी
Showing|দেখানো হচ্ছে|दिखा रहे हैं
of|এর মধ্যে|में से
records|রেকর্ড|रिकॉर्ड
No records yet.|এখনও কোনো রেকর্ড নেই।|अभी कोई रिकॉर्ड नहीं।
No staff match this stage or search.|এই পর্যায়ে বা অনুসন্ধানে কোনো কর্মী নেই।|इस चरण या खोज में कोई कर्मचारी नहीं मिला।
Refresh|রিফ্রেশ|रीफ़्रेश
Export CSV|CSV এক্সপোর্ট|CSV निर्यात
Export variance CSV|পার্থক্যের CSV এক্সপোর্ট|अंतर CSV निर्यात
Save|সংরক্ষণ|सहेजें
Cancel|বাতিল|रद्द करें
Edit|সম্পাদনা|संपादित करें
Manage|পরিচালনা|प्रबंधित करें
Actions|করণীয়|कार्रवाई
Action|করণীয়|कार्रवाई
Details|বিস্তারিত|विवरण
View|দেখুন|देखें
Visit|ভিজিট|दौरा
Visit details|ভিজিটের বিবরণ|दौरे का विवरण
My visits|আমার ভিজিট|मेरे दौरे
Stock verification jobs|স্টক যাচাইয়ের কাজ|स्टॉक सत्यापन कार्य
Follow the status of each count from request to sign-off.|অনুরোধ থেকে অনুমোদন পর্যন্ত গণনার অবস্থা দেখুন।|अनुरोध से मंजूरी तक हर गणना की स्थिति देखें।
Request stock count|স্টক গণনার অনুরোধ|स्टॉक गणना का अनुरोध
Request physical stock verification|ফিজিক্যাল স্টক যাচাইয়ের অনুরোধ|भौतिक स्टॉक सत्यापन का अनुरोध
Camera check-in|ক্যামেরা চেক-ইন|कैमरा चेक-इन
Camera check-out|ক্যামেরা চেক-আউট|कैमरा चेक-आउट
Check-in|চেক-ইন|चेक-इन
Check-out|চেক-আউট|चेक-आउट
Check-in / out|চেক-ইন / আউট|चेक-इन / आउट
Confirm check-in|চেক-ইন নিশ্চিত করুন|चेक-इन की पुष्टि करें
Check out & submit|চেক-আউট ও জমা দিন|चेक-आउट और जमा करें
Submit count & check out|গণনা জমা ও চেক-আউট|गणना जमा करें और चेक-आउट
Get current location|বর্তমান অবস্থান নিন|वर्तमान स्थान लें
Open live camera|লাইভ ক্যামেরা খুলুন|लाइव कैमरा खोलें
Take photo|ছবি তুলুন|फ़ोटो लें
Workplace map|কর্মস্থলের মানচিত্র|कार्यस्थल का नक्शा
Mark returning|ফেরার স্ট্যাটাস দিন|वापसी दर्ज करें
Count stock|স্টক গণনা করুন|स्टॉक गिनें
Blind stock count|বইয়ের স্টক ছাড়া গণনা|बही स्टॉक छिपाकर गणना
Count method|গণনার পদ্ধতি|गणना विधि
Physical quantity|ফিজিক্যাল পরিমাণ|भौतिक मात्रा
Book quantity|বইয়ের পরিমাণ|बही मात्रा
Book|বইয়ের পরিমাণ|बही
Physical|ফিজিক্যাল|भौतिक
Short / excess|কম / বেশি|कम / अधिक
Value difference|মূল্যের পার্থক্য|मूल्य अंतर
Evidence|প্রমাণ|प्रमाण
Stock evidence photo|স্টকের প্রমাণের ছবি|स्टॉक प्रमाण फ़ोटो
Manual|ম্যানুয়াল|मैनुअल
Barcode assisted|বারকোড সহায়তায়|बारकोड सहायता
Photo assisted (confirmed)|ছবির সাহায্যে (নিশ্চিত)|फ़ोटो सहायता (पुष्ट)
Scan barcode|বারকোড স্ক্যান|बारकोड स्कैन
Barcode scanner|বারকোড স্ক্যানার|बारकोड स्कैनर
Scan photo for visible barcodes|ছবির দৃশ্যমান বারকোড স্ক্যান|फ़ोटो के दिखने वाले बारकोड स्कैन
Item / SKU|আইটেম / SKU|आइटम / SKU
Item|আইটেম|आइटम
Item name|আইটেমের নাম|आइटम का नाम
SKU / barcode|SKU / বারকোড|SKU / बारकोड
SKU / location lines|SKU / অবস্থানের সারি|SKU / स्थान पंक्तियाँ
Location|অবস্থান|स्थान
Source|উৎস|स्रोत
Internal|অভ্যন্তরীণ|आंतरिक
Photo|ছবি|फ़ोटो
Product photo|পণ্যের ছবি|उत्पाद फ़ोटो
Site photo|কর্মস্থলের ছবি|कार्यस्थल फ़ोटो
Stock lines|স্টক সারি|स्टॉक पंक्तियाँ
Units|ইউনিট|इकाइयाँ
Unit|একক|इकाई
Cost|খরচ|लागत
Price|মূল্য|मूल्य
Internal cost|অভ্যন্তরীণ খরচ|आंतरिक लागत
Selling price|বিক্রয় মূল্য|बिक्री मूल्य
Add product|পণ্য যোগ করুন|उत्पाद जोड़ें
Add client|ক্লায়েন্ট যোগ করুন|ग्राहक जोड़ें
Import / sync|ইম্পোর্ট / সিঙ্ক|आयात / सिंक
Sync inventory|স্টক সিঙ্ক করুন|स्टॉक सिंक करें
Confirm import|ইম্পোর্ট নিশ্চিত করুন|आयात की पुष्टि करें
Connect stock source|স্টকের উৎস সংযোগ করুন|स्टॉक स्रोत जोड़ें
Import preview|ইম্পোর্ট প্রিভিউ|आयात पूर्वावलोकन
Stock in/out|স্টক আসা / যাওয়া|स्टॉक आवक / जावक
Stock movement|স্টকের চলাচল|स्टॉक लेनदेन
Quantity (+ receipt / − issue)|পরিমাণ (+ প্রাপ্তি / − ইস্যু)|मात्रा (+ आवक / − जावक)
Reason / reference|কারণ / রেফারেন্স|कारण / संदर्भ
Warehouse / shop zones|গুদাম / দোকানের এলাকা|गोदाम / दुकान क्षेत्र
Stock locations|স্টকের অবস্থান|स्टॉक स्थान
Stock location photo|স্টকের অবস্থানের ছবি|स्टॉक स्थान फ़ोटो
Book quantities, item images and internal prices|বইয়ের পরিমাণ, পণ্যের ছবি ও অভ্যন্তরীণ মূল্য|बही मात्रा, उत्पाद चित्र और आंतरिक कीमतें
Client network|ক্লায়েন্ট নেটওয়ার্ক|ग्राहक नेटवर्क
Registered clients|নিবন্ধিত ক্লায়েন্ট|पंजीकृत ग्राहक
Business|ব্যবসা|व्यवसाय
Business name|ব্যবসার নাম|व्यवसाय का नाम
Industry|শিল্পখাত|उद्योग
Industry / business type|শিল্প / ব্যবসার ধরন|उद्योग / व्यवसाय का प्रकार
Address|ঠিকানা|पता
Full site address|কর্মস্থলের সম্পূর্ণ ঠিকানা|कार्यस्थल का पूरा पता
Site / full address|কর্মস্থল / সম্পূর্ণ ঠিকানা|कार्यस्थल / पूरा पता
Area|এলাকা|क्षेत्रफल
Floor area (sq ft)|মেঝের ক্ষেত্রফল (বর্গফুট)|फर्श का क्षेत्रफल (वर्ग फुट)
Owner name|মালিকের নাম|मालिक का नाम
Owner email|মালিকের ইমেইল|मालिक का ईमेल
Initial owner password|মালিকের প্রাথমিক পাসওয়ার্ড|मालिक का प्रारंभिक पासवर्ड
Initial password|প্রাথমিক পাসওয়ার্ড|प्रारंभिक पासवर्ड
Owner access|মালিকের অ্যাক্সেস|मालिक की पहुँच
Add client and owner login|ক্লায়েন্ট ও মালিকের লগ ইন যোগ|ग्राहक और मालिक का लॉग इन जोड़ें
Add approver / coach|অনুমোদনকারী / কোচ যোগ|अनुमोदक / कोच जोड़ें
Create approval authority or fleet coach|অনুমোদনকারী বা ফ্লিট কোচ তৈরি|अनुमोदन अधिकारी या फ्लीट कोच बनाएँ
Client (approver only)|ক্লায়েন্ট (শুধু অনুমোদনকারীর জন্য)|ग्राहक (केवल अनुमोदक)
Role|ভূমিকা|भूमिका
Independent approval|স্বাধীন অনুমোদন|स्वतंत्र अनुमोदन
Require separate approval authority|পৃথক অনুমোদনকারী প্রয়োজন|अलग अनुमोदन अधिकारी आवश्यक
Required|প্রয়োজনীয়|आवश्यक
Owner only|শুধু মালিক|केवल मालिक
Service type|সেবার ধরন|सेवा प्रकार
Stock verification|স্টক যাচাই|स्टॉक सत्यापन
Frequency|কতবার|आवृत्ति
One-time|একবার|एक बार
Weekly (1 day)|সাপ্তাহিক (১ দিন)|साप्ताहिक (1 दिन)
Weekly (2 days)|সাপ্তাহিক (২ দিন)|साप्ताहिक (2 दिन)
Monthly|মাসিক|मासिक
Weekly|সাপ্তাহিক|साप्ताहिक
Per visit|প্রতি ভিজিট|प्रति दौरा
Billing preference|বিলিং পছন্দ|बिलिंग प्राथमिकता
Requested visit date|অনুরোধ করা ভিজিটের তারিখ|अनुरोधित दौरे की तारीख
Next visit date|পরবর্তী ভিজিটের তারিখ|अगले दौरे की तारीख
Requested date|অনুরোধ করা তারিখ|अनुरोधित तारीख
Estimated hours|আনুমানিক ঘণ্টা|अनुमानित घंटे
Estimated units|আনুমানিক ইউনিট|अनुमानित इकाइयाँ
Inventory value (₹)|স্টকের মূল্য (₹)|स्टॉक मूल्य (₹)
Optional site latitude|কর্মস্থলের অক্ষাংশ (ঐচ্ছিক)|कार्यस्थल अक्षांश (वैकल्पिक)
Optional site longitude|কর্মস্থলের দ্রাঘিমাংশ (ঐচ্ছিক)|कार्यस्थल देशांतर (वैकल्पिक)
Site radius (m)|কর্মস্থলের ব্যাসার্ধ (মি)|कार्यस्थल त्रिज्या (मी)
Scope / special instructions|কাজের বিবরণ / বিশেষ নির্দেশ|कार्य विवरण / विशेष निर्देश
Send request|অনুরোধ পাঠান|अनुरोध भेजें
Quote|দর প্রস্তাব|कोटेशन
Set quote|দর নির্ধারণ|कोटेशन तय करें
Set client quotation|ক্লায়েন্টের দর নির্ধারণ|ग्राहक का कोटेशन तय करें
Final service fee (₹)|চূড়ান্ত সেবা ফি (₹)|अंतिम सेवा शुल्क (₹)
Quotation basis / terms|দরের ভিত্তি / শর্ত|कोटेशन का आधार / शर्तें
Send quote|দর পাঠান|कोटेशन भेजें
Accept quote|দর গ্রহণ করুন|कोटेशन स्वीकार करें
Accept & request assignment|গ্রহণ ও কর্মী বরাদ্দের অনুরোধ|स्वीकार करें और आवंटन माँगें
Assign staff|কর্মী নির্ধারণ করুন|कर्मचारी आवंटित करें
Assign field staff|মাঠকর্মী নির্ধারণ|फील्ड कर्मचारी आवंटित करें
Verified staff|যাচাইকৃত কর্মী|सत्यापित कर्मचारी
Assign recount|পুনর্গণনা বরাদ্দ|दोबारा गणना आवंटित करें
Next recurring visit|পরবর্তী নিয়মিত ভিজিট|अगला नियमित दौरा
Schedule next recurring visit|পরবর্তী নিয়মিত ভিজিট নির্ধারণ|अगला नियमित दौरा तय करें
Review physical count|ফিজিক্যাল গণনা পর্যালোচনা|भौतिक गणना की समीक्षा
Approve / return for recount|অনুমোদন / পুনর্গণনার জন্য ফেরত|मंजूर करें / दोबारा गणना के लिए लौटाएँ
Owner sign-off|মালিকের চূড়ান্ত অনুমোদন|मालिक की अंतिम मंजूरी
Independent verification|স্বাধীন যাচাই|स्वतंत्र सत्यापन
Approve|অনুমোদন|मंजूर करें
Reject|প্রত্যাখ্যান|अस्वीकार करें
Approve verification|যাচাই অনুমোদন|सत्यापन मंजूर करें
Reject / reopen|প্রত্যাখ্যান / পুনরায় খুলুন|अस्वीकार / फिर खोलें
Return for recount|পুনর্গণনার জন্য ফেরত|दोबारा गणना के लिए लौटाएँ
Decision|সিদ্ধান্ত|निर्णय
Remarks|মন্তব্য|टिप्पणी
Review remarks|পর্যালোচনার মন্তব্য|समीक्षा टिप्पणी
Confirmation / remarks|নিশ্চিতকরণ / মন্তব্য|पुष्टि / टिप्पणी
Reason and evidence notes|কারণ ও প্রমাণের নোট|कारण और प्रमाण नोट
Satisfaction rating|সন্তুষ্টির রেটিং|संतुष्टि रेटिंग
Client satisfied with completed work|ক্লায়েন্ট সম্পূর্ণ কাজে সন্তুষ্ট|ग्राहक पूरे कार्य से संतुष्ट
Optional staff tip (₹)|ঐচ্ছিক কর্মী টিপ (₹)|वैकल्पिक कर्मचारी टिप (₹)
Satisfied|সন্তুষ্ট|संतुष्ट
Not satisfied|সন্তুষ্ট নন|संतुष्ट नहीं
Count lines|গণনার সারি|गणना पंक्तियाँ
Hours|ঘণ্টা|घंटे
Fee|ফি|शुल्क
Service fee basis|সেবা ফি ভিত্তি|सेवा शुल्क का आधार
Payments & payouts|পেমেন্ট ও কর্মীর প্রাপ্য|भुगतान और कर्मचारी निकासी
Compensation policy|পারিশ্রমিক নীতি|पारिश्रमिक नीति
Client fee + tips|ক্লায়েন্ট ফি + টিপ|ग्राहक शुल्क + टिप
Tip|টিপ|टिप
Fixed|নির্দিষ্ট|निश्चित
Satisfaction|সন্তুষ্টি|संतुष्टि
Weekly incentive|সাপ্তাহিক ইনসেনটিভ|साप्ताहिक प्रोत्साहन
Weekly review|সাপ্তাহিক পর্যালোচনা|साप्ताहिक समीक्षा
Record receipt|প্রাপ্তি রেকর্ড|प्राप्ति दर्ज करें
Receipt|প্রাপ্তি|प्राप्ति
Record cleared client receipt|ক্লায়েন্টের নিশ্চিত প্রাপ্তি রেকর্ড|ग्राहक की पुष्टि की प्राप्ति दर्ज करें
Amount received (₹)|প্রাপ্ত পরিমাণ (₹)|प्राप्त राशि (₹)
Bank / payment reference|ব্যাংক / পেমেন্ট রেফারেন্স|बैंक / भुगतान संदर्भ
Approve weekly performance incentive|সাপ্তাহিক কর্মদক্ষতার ইনসেনটিভ অনুমোদন|साप्ताहिक प्रदर्शन प्रोत्साहन मंजूर करें
Timing, visit and quality review remarks|সময়, ভিজিট ও গুণমানের পর্যালোচনা|समय, दौरे और गुणवत्ता की समीक्षा
Withdrawal requests|উত্তোলনের অনুরোধ|निकासी अनुरोध
Withdrawals|উত্তোলন|निकासी
Request withdrawal|উত্তোলনের অনুরোধ|निकासी का अनुरोध
Amount (₹)|পরিমাণ (₹)|राशि (₹)
Amount|পরিমাণ|राशि
Record paid|পরিশোধ রেকর্ড|भुगतान दर्ज करें
Confirm external payout|বাহ্যিক পরিশোধ নিশ্চিত করুন|बाहरी भुगतान की पुष्टि
Unique payment reference|অনন্য পেমেন্ট রেফারেন্স|विशिष्ट भुगतान संदर्भ
Payment reference|পেমেন্ট রেফারেন্স|भुगतान संदर्भ
My earnings|আমার আয়|मेरी आय
My wallet|আমার ওয়ালেট|मेरा वॉलेट
Visit earnings|ভিজিটের আয়|दौरे की आय
Incentive breakdown|ইনসেনটিভের বিবরণ|प्रोत्साहन विवरण
Rank & rewards|র‍্যাঙ্ক ও পুরস্কার|रैंक और पुरस्कार
Granted rewards|প্রদত্ত পুরস্কার|दिए गए पुरस्कार
Reward|পুরস্কার|पुरस्कार
Grant reward|পুরস্কার দিন|पुरस्कार दें
Grant staff reward|কর্মীকে পুরস্কার দিন|कर्मचारी को पुरस्कार दें
Amount/value, conditions and delivery reference|পরিমাণ/মূল্য, শর্ত ও প্রদানের রেফারেন্স|राशि/मूल्य, शर्तें और वितरण संदर्भ
Bronze|ব্রোঞ্জ|कांस्य
Silver|সিলভার|रजत
Gold|গোল্ড|स्वर्ण
Platinum|প্ল্যাটিনাম|प्लैटिनम
Diamond|ডায়মন্ড|डायमंड
Field team|মাঠকর্মী দল|फील्ड टीम
Staff directory|কর্মী ডিরেক্টরি|कर्मचारी निर्देशिका
Staff status|কর্মীর অবস্থা|कर्मचारी स्थिति
Manage staff|কর্মী পরিচালনা|कर्मचारी प्रबंधन
Open profile|প্রোফাইল খুলুন|प्रोफ़ाइल खोलें
Review profile|প্রোফাইল পর্যালোচনা|प्रोफ़ाइल समीक्षा
Review / call log|পর্যালোচনা / কল লগ|समीक्षा / कॉल लॉग
Hold / block|স্থগিত / ব্লক|स्थगित / ब्लॉक
Staff account control|কর্মীর অ্যাকাউন্ট নিয়ন্ত্রণ|कर्मचारी खाता नियंत्रण
Verification pending|যাচাই বাকি|सत्यापन लंबित
Verification status|যাচাইয়ের অবস্থা|सत्यापन स्थिति
My profile|আমার প্রোফাইল|मेरी प्रोफ़ाइल
Manager|ম্যানেজার|प्रबंधक
Fleet coach|ফ্লিট কোচ|फ्लीट कोच
Pending|বাকি|लंबित
Submit / edit profile|প্রোফাইল জমা / সম্পাদনা|प्रोफ़ाइल जमा / संपादित करें
Staff application|কর্মীর আবেদন|कर्मचारी आवेदन
Mobile number|মোবাইল নম্বর|मोबाइल नंबर
Aadhaar last four digits only|আধারের শেষ চার অঙ্ক মাত্র|आधार के केवल अंतिम चार अंक
Bank account last four digits|ব্যাংক অ্যাকাউন্টের শেষ চার অঙ্ক|बैंक खाते के अंतिम चार अंक
Profile photo|প্রোফাইল ছবি|प्रोफ़ाइल फ़ोटो
Masked identity proof|মাস্ক করা পরিচয় প্রমাণ|मास्क किया पहचान प्रमाण
Redacted bank proof|গোপন তথ্য ঢাকা ব্যাংক প্রমাণ|संवेदनशील जानकारी हटाया बैंक प्रमाण
Qualification (optional)|যোগ্যতা (ঐচ্ছিক)|योग्यता (वैकल्पिक)
Experience (optional)|অভিজ্ঞতা (ঐচ্ছিক)|अनुभव (वैकल्पिक)
Skills (optional)|দক্ষতা (ঐচ্ছিক)|कौशल (वैकल्पिक)
Submit for verification|যাচাইয়ের জন্য জমা করুন|सत्यापन के लिए जमा करें
Identity protection|পরিচয় সুরক্ষা|पहचान सुरक्षा
Update travel mode|যাতায়াতের মাধ্যম আপডেট|यात्रा साधन अपडेट करें
Digital staff ID|ডিজিটাল কর্মী আইডি|डिजिटल कर्मचारी आईडी
Download ID card|আইডি কার্ড ডাউনলোড|आईडी कार्ड डाउनलोड
Physical Stock Associate|ফিজিক্যাল স্টক সহযোগী|भौतिक स्टॉक सहयोगी
Fleet monitoring|ফ্লিট পর্যবেক্ষণ|फ्लीट निगरानी
Fleet reviews|ফ্লিট পর্যালোচনা|फ्लीट समीक्षा
Review history|পর্যালোচনার ইতিহাস|समीक्षा इतिहास
New review|নতুন পর্যালোচনা|नई समीक्षा
Fleet coach review|ফ্লিট কোচ পর্যালোচনা|फ्लीट कोच समीक्षा
Review outcome|পর্যালোচনার ফল|समीक्षा परिणाम
Review type|পর্যালোচনার ধরন|समीक्षा प्रकार
Topic|বিষয়|विषय
Outcome|ফলাফল|परिणाम
Discussion notes / action|আলোচনার নোট / ব্যবস্থা|चर्चा नोट / कार्रवाई
Consented review photo (optional)|সম্মতিসহ পর্যালোচনার ছবি (ঐচ্ছিক)|सहमति सहित समीक्षा फ़ोटो (वैकल्पिक)
Performance|কর্মদক্ষতা|प्रदर्शन
Photo call|ফটো কল|फ़ोटो कॉल
Behaviour|আচরণ|व्यवहार
Leave|ছুটি|छुट्टी
Training|প্রশিক্ষণ|प्रशिक्षण
Safety|নিরাপত্তা|सुरक्षा
Yes|হ্যাঁ|हाँ
No|না|नहीं
Follow-up required|পরবর্তী পদক্ষেপ প্রয়োজন|फ़ॉलो-अप आवश्यक
Requests & benefits|অনুরোধ ও সুবিধা|अनुरोध और लाभ
Uniform & equipment|ইউনিফর্ম ও সরঞ্জাম|वर्दी और उपकरण
Long-service benefits|দীর্ঘমেয়াদি কাজের সুবিধা|दीर्घकालिक सेवा लाभ
New request|নতুন অনুরোধ|नया अनुरोध
Request type|অনুরোধের ধরন|अनुरोध का प्रकार
Type|ধরন|प्रकार
Request|অনুরোধ|अनुरोध
Review request|অনুরোধ পর্যালোচনা|अनुरोध की समीक्षा
Remarks / agreed terms|মন্তব্য / সম্মত শর্ত|टिप्पणी / सहमत शर्तें
Details, dates, preferred payment or arrangement|বিবরণ, তারিখ, পেমেন্ট বা ব্যবস্থা|विवरण, तारीखें, पसंदीदा भुगतान या व्यवस्था
Receipt / uniform photo if applicable|রসিদ / ইউনিফর্ম ছবি (প্রযোজ্য হলে)|रसीद / वर्दी फ़ोटो यदि लागू हो
Uniform / kit|ইউনিফর্ম / কিট|वर्दी / किट
Uniform received|ইউনিফর্ম প্রাপ্ত|वर्दी प्राप्त
Insurance interest|বিমায় আগ্রহ|बीमा में रुचि
Hiring interest|নিয়োগে আগ্রহ|नियुक्ति में रुचि
Permanent hiring|স্থায়ী নিয়োগ|स्थायी नियुक्ति
Part-time hiring|পার্ট-টাইম নিয়োগ|अंशकालिक नियुक्ति
Operations advice|পরিচালনা পরামর্শ|संचालन सलाह
Discuss|আলোচনা|चर्चा
Review|পর্যালোচনা|समीक्षा
Support tickets|সহায়তা টিকিট|सहायता टिकट
Ticket history|টিকিটের ইতিহাস|टिकट इतिहास
New ticket|নতুন টিকিট|नया टिकट
Raise support ticket|সহায়তা টিকিট তৈরি|सहायता टिकट बनाएँ
Subject|বিষয়|विषय
Describe issue|সমস্যার বিবরণ|समस्या बताएँ
Share with fleet coach for assistance|সহায়তার জন্য ফ্লিট কোচকে জানান|सहायता के लिए फ्लीट कोच को भेजें
Reply|উত্তর|उत्तर
Ticket reply|টিকিটের উত্তর|टिकट उत्तर
Message|বার্তা|संदेश
Close ticket after reply|উত্তরের পর টিকিট বন্ধ|उत्तर के बाद टिकट बंद करें
Announcements|ঘোষণা|घोषणाएँ
Send announcement|ঘোষণা পাঠান|घोषणा भेजें
Publish announcement|ঘোষণা প্রকাশ করুন|घोषणा प्रकाशित करें
Audience|প্রাপক|प्राप्तकर्ता
Title|শিরোনাম|शीर्षक
Read aloud|শুনুন|सुनें
Knowledge resources|জ্ঞান ও প্রশিক্ষণ|ज्ञान और प्रशिक्षण
Add training resource|প্রশিক্ষণ সামগ্রী যোগ|प्रशिक्षण सामग्री जोड़ें
Add knowledge resource|জ্ঞান সামগ্রী যোগ|ज्ञान सामग्री जोड़ें
Resource title|সামগ্রীর শিরোনাম|सामग्री शीर्षक
Content / training notes|বিষয়বস্তু / প্রশিক্ষণ নোট|सामग्री / प्रशिक्षण नोट्स
Optional PDF or PowerPoint learning file|ঐচ্ছিক PDF বা PowerPoint ফাইল|वैकल्पिक PDF या PowerPoint फ़ाइल
Open training file|প্রশিক্ষণ ফাইল খুলুন|प्रशिक्षण फ़ाइल खोलें
Account security|অ্যাকাউন্ট সুরক্ষা|खाता सुरक्षा
Change password|পাসওয়ার্ড বদলান|पासवर्ड बदलें
Current password|বর্তমান পাসওয়ার্ড|वर्तमान पासवर्ड
New password (10+ characters)|নতুন পাসওয়ার্ড (১০+ অক্ষর)|नया पासवर्ड (10+ अक्षर)
Quotation rate settings|দরের রেট সেটিংস|कोटेशन दर सेटिंग्स
Quotation formula|দর গণনার সূত্র|कोटेशन गणना सूत्र
Edit rate formula|রেট সূত্র সম্পাদনা|दर सूत्र संपादित करें
Base fee|মূল ফি|आधार शुल्क
Per hour|প্রতি ঘণ্টা|प्रति घंटा
Per SKU|প্রতি SKU|प्रति SKU
Per sq ft|প্রতি বর্গফুট|प्रति वर्ग फुट
Per ₹ inventory value|প্রতি ₹ স্টক মূল্য|प्रति ₹ स्टॉक मूल्य
Per unit|প্রতি ইউনিট|प्रति इकाई
Workplace conduct & data privacy|কর্মক্ষেত্রের আচরণ ও গোপনীয়তা|कार्यस्थल आचरण और डेटा गोपनीयता
Startup sound (where browser permits)|শুরুর শব্দ (ব্রাউজারের অনুমতি থাকলে)|स्टार्टअप ध्वनि (ब्राउज़र की अनुमति पर)
Audit trail|অডিট ট্রেইল|ऑडिट ट्रेल
Activity|কার্যকলাপ|गतिविधि
Time|সময়|समय
User|ব্যবহারকারী|उपयोगकर्ता
Reference|রেফারেন্স|संदर्भ
Date|তারিখ|तारीख
Status|অবস্থা|स्थिति
Notes|নোট|नोट्स
Maximum 3 MB|সর্বোচ্চ ৩ MB|अधिकतम 3 MB
No announcements yet.|এখনও কোনো ঘোষণা নেই।|अभी कोई घोषणा नहीं।
No new announcements.|নতুন ঘোষণা নেই।|कोई नई घोषणा नहीं।
No jobs yet.|এখনও কোনো কাজ নেই।|अभी कोई कार्य नहीं।
No jobs assigned.|কোনো কাজ নির্ধারিত হয়নি।|कोई कार्य आवंटित नहीं।
No matching jobs|মিল থাকা কাজ নেই|कोई मेल खाता कार्य नहीं
No staff records.|কর্মীর রেকর্ড নেই।|कर्मचारी रिकॉर्ड नहीं।
No tickets yet.|এখনও কোনো টিকিট নেই।|अभी कोई टिकट नहीं।
No inventory items. Add products or import book stock.|স্টকের আইটেম নেই। পণ্য যোগ বা বইয়ের স্টক ইম্পোর্ট করুন।|स्टॉक आइटम नहीं। उत्पाद जोड़ें या बही स्टॉक आयात करें।
Saved successfully|সফলভাবে সংরক্ষিত|सफलतापूर्वक सहेजा गया
Count saved|গণনা সংরক্ষিত|गणना सहेजी गई
Request failed|অনুরোধ ব্যর্থ|अनुरोध विफल
Invalid email or password|ইমেইল বা পাসওয়ার্ড ভুল|ईमेल या पासवर्ड गलत
Please sign in|লগ ইন করুন|कृपया लॉग इन करें
Access denied|অ্যাক্সেস নিষিদ্ধ|पहुँच अस्वीकृत
Account on hold or blocked|অ্যাকাউন্ট স্থগিত বা ব্লক|खाता स्थगित या ब्लॉक
No staff available|কর্মী উপলব্ধ নেই|कर्मचारी उपलब्ध नहीं
No verified available staff|যাচাইকৃত উপলব্ধ কর্মী নেই|सत्यापित उपलब्ध कर्मचारी नहीं
Dispatch refreshed|ডিসপ্যাচ রিফ্রেশ হয়েছে|डिस्पैच रीफ़्रेश हुआ
Fleet status refreshed|ফ্লিট অবস্থা রিফ্রেশ হয়েছে|फ्लीट स्थिति रीफ़्रेश हुई
Check in first|আগে চেক-ইন করুন|पहले चेक-इन करें
GPS unavailable|GPS উপলব্ধ নয়|GPS उपलब्ध नहीं
Get GPS before taking photo|ছবি তোলার আগে GPS নিন|फ़ोटो लेने से पहले GPS लें
Capture GPS and photo before submitting|জমা দেওয়ার আগে GPS ও ছবি নিন|जमा करने से पहले GPS और फ़ोटो लें
Allow location access and try again|অবস্থানের অনুমতি দিয়ে আবার চেষ্টা করুন|स्थान की अनुमति देकर फिर प्रयास करें
No cleared balance available|নিশ্চিত ব্যালেন্স নেই|स्वीकृत शेष उपलब्ध नहीं
Account created. Sign in and submit your profile.|অ্যাকাউন্ট তৈরি হয়েছে। লগ ইন করে প্রোফাইল জমা দিন।|खाता बन गया। लॉग इन करके प्रोफ़ाइल जमा करें।
Password changed. Sign in again.|পাসওয়ার্ড বদলেছে। আবার লগ ইন করুন।|पासवर्ड बदल गया। फिर लॉग इन करें।
Speech unavailable on this browser|এই ব্রাউজারে বক্তব্য শোনা যায় না|इस ब्राउज़र में वाचन उपलब्ध नहीं
Staff stage changed; refresh the list|কর্মীর পর্যায় পরিবর্তিত। তালিকা রিফ্রেশ করুন|कर्मचारी का चरण बदला। सूची रीफ़्रेश करें
Language saved|ভাষা সংরক্ষিত|भाषा सहेजी गई
Language updated|ভাষা আপডেট হয়েছে|भाषा अपडेट हुई
Create and manage owner accounts and stock locations.|মালিকের অ্যাকাউন্ট ও স্টকের অবস্থান তৈরি ও পরিচালনা করুন।|मालिक खाते और स्टॉक स्थान बनाएँ व प्रबंधित करें।
Recent app activity, staff account status and assigned visits.|সাম্প্রতিক অ্যাপ কার্যকলাপ, কর্মীর অ্যাকাউন্ট ও ভিজিট।|हाल की ऐप गतिविधि, कर्मचारी खाता स्थिति और निर्धारित दौरे।
Document staff calls, leave, performance and behaviour.|কর্মীর কল, ছুটি, কর্মদক্ষতা ও আচরণ রেকর্ড করুন।|कर्मचारी कॉल, छुट्टी, प्रदर्शन और व्यवहार दर्ज करें।
Manual settlement records and staff entitlement tracking.|ম্যানুয়াল পেমেন্ট রেকর্ড ও কর্মীর প্রাপ্য পর্যবেক্ষণ।|मैनुअल निपटान रिकॉर्ड और कर्मचारी देय राशि की निगरानी।
Cleared balance, incentives, salary/fee and withdrawal history.|নিশ্চিত ব্যালেন্স, ইনসেনটিভ, বেতন/ফি ও উত্তোলনের ইতিহাস।|स्वीकृत शेष, प्रोत्साहन, वेतन/शुल्क और निकासी इतिहास।
Hiring, leave, kit and performance-related requests.|নিয়োগ, ছুটি, কিট ও কর্মদক্ষতার অনুরোধ।|नियुक्ति, छुट्टी, किट और प्रदर्शन संबंधी अनुरोध।
Announcements and activity updates.|ঘোষণা ও কার্যকলাপের আপডেট।|घोषणाएँ और गतिविधि अपडेट।
Training, SOPs, onboarding and workplace guidance.|প্রশিক্ষণ, SOP, অনবোর্ডিং ও কর্মক্ষেত্রের নির্দেশিকা।|प्रशिक्षण, SOP, ऑनबोर्डिंग और कार्यस्थल मार्गदर्शन।
Personal preferences and operating policies.|ব্যক্তিগত পছন্দ ও পরিচালনা নীতি।|व्यक्तिगत प्राथमिकताएँ और संचालन नीतियाँ।
Most recent server-recorded operations.|সার্ভারে রেকর্ড করা সাম্প্রতিক কার্যক্রম।|सर्वर में दर्ज नवीनतम गतिविधियाँ।
Raise operational, payment, access or behaviour issues.|কাজ, পেমেন্ট, অ্যাক্সেস বা আচরণের সমস্যা জানান।|संचालन, भुगतान, पहुँच या व्यवहार की समस्या उठाएँ।
Show your ID when visiting assigned clients.|নির্ধারিত ক্লায়েন্টের কাছে ভিজিটে আইডি দেখান।|निर्धारित ग्राहक के दौरे पर अपना आईडी दिखाएँ।
Your verification documents remain private.|আপনার যাচাইয়ের নথি ব্যক্তিগত থাকবে।|आपके सत्यापन दस्तावेज़ निजी रहेंगे।
Verification, performance and access controls.|যাচাই, কর্মদক্ষতা ও অ্যাক্সেস নিয়ন্ত্রণ।|सत्यापन, प्रदर्शन और पहुँच नियंत्रण।
Staff assigned to your business.|আপনার ব্যবসায় নির্ধারিত কর্মী।|आपके व्यवसाय के लिए आवंटित कर्मचारी।
Return ETA is entered by staff, not calculated from GPS. No continuous or personal location tracking.|ফেরার সময় কর্মী দেন, GPS থেকে গণনা হয় না। ব্যক্তিগত বা অবিরাম অবস্থান ট্র্যাক করা হয় না।|वापसी का समय कर्मचारी बताते हैं, GPS से नहीं। लगातार या निजी स्थान ट्रैक नहीं होता।
No personal travel details or continuous GPS. Travel stages are self-reported; check-in/out evidence is separate.|ব্যক্তিগত যাতায়াতের তথ্য বা অবিরাম GPS নেই। যাত্রার অবস্থা কর্মী দেন; চেক-ইন/আউট প্রমাণ পৃথক।|निजी यात्रा विवरण या लगातार GPS नहीं। यात्रा चरण कर्मचारी बताते हैं; चेक-इन/आउट प्रमाण अलग है।
Online = authenticated app activity within 3 minutes. Auto refresh while this screen is open; no background GPS tracking.|অনলাইন = গত ৩ মিনিটে লগ ইন করা অ্যাপ কার্যকলাপ। পাতা খোলা থাকলে রিফ্রেশ; ব্যাকগ্রাউন্ড GPS নেই।|ऑनलाइन = पिछले 3 मिनट में प्रमाणित ऐप गतिविधि। स्क्रीन खुली होने पर रीफ़्रेश; बैकग्राउंड GPS नहीं।
Enter your own approximate duration, or leave blank. This is not a GPS prediction and no automatic penalty is applied.|নিজের আনুমানিক সময় দিন বা ফাঁকা রাখুন। GPS অনুমান নয় এবং স্বয়ংক্রিয় জরিমানা নেই।|अपना अनुमानित समय दें या खाली छोड़ें। यह GPS अनुमान नहीं है और कोई स्वचालित दंड नहीं लगता।
Only enter a duration confirmed by the staff member. This does not record their personal location.|শুধু কর্মীর নিশ্চিত সময় লিখুন। ব্যক্তিগত অবস্থান রেকর্ড হয় না।|केवल कर्मचारी द्वारा पुष्टि किया समय दर्ज करें। निजी स्थान दर्ज नहीं होता।
Set your availability or go directly to an assigned client. En route and returning are optional status updates; normal camera check-in/out is still required for work verification.|উপলব্ধতা নির্ধারণ করুন বা সরাসরি নির্ধারিত ক্লায়েন্টের কাছে যান। পথে ও ফেরার অবস্থা ঐচ্ছিক; কাজ যাচাইয়ে ক্যামেরা চেক-ইন/আউট প্রয়োজন।|उपलब्धता तय करें या सीधे आवंटित ग्राहक के पास जाएँ। रास्ते और वापसी के अपडेट वैकल्पिक हैं; कार्य सत्यापन के लिए कैमरा चेक-इन/आउट आवश्यक है।
Private time is not location tracked.|ব্যক্তিগত সময়ে অবস্থান ট্র্যাক করা হয় না।|निजी समय में स्थान ट्रैक नहीं होता।
Only for authorized InvenNex assignments. Verification status must be checked in the app.|শুধু অনুমোদিত InvenNex কাজের জন্য। অ্যাপে যাচাইয়ের অবস্থা দেখুন।|केवल अधिकृत InvenNex कार्यों के लिए। सत्यापन स्थिति ऐप में देखें।
Capture a current site photo and GPS. Location is collected only for this visit. The stamped address is the assigned workplace; coordinates are device-reported.|কর্মস্থলের বর্তমান ছবি ও GPS নিন। শুধু এই ভিজিটের অবস্থান নেওয়া হয়। স্ট্যাম্পের ঠিকানা নির্ধারিত কর্মস্থল ও স্থানাঙ্ক ডিভাইস থেকে আসে।|कार्यस्थल की वर्तमान फ़ोटो और GPS लें। स्थान केवल इस दौरे के लिए लिया जाता है। मुद्रित पता आवंटित कार्यस्थल है और निर्देशांक उपकरण से आते हैं।
GPS, browser time and photo are evidence, not a guarantee against spoofing. Server time will be retained independently.|GPS, ব্রাউজারের সময় ও ছবি প্রমাণ, কিন্তু জালিয়াতির বিরুদ্ধে নিশ্চয়তা নয়। সার্ভারের সময় আলাদাভাবে রাখা হবে।|GPS, ब्राउज़र समय और फ़ोटो प्रमाण हैं, लेकिन छेड़छाड़ रोकने की गारंटी नहीं। सर्वर समय अलग रखा जाएगा।
Camera capture fallback (device photo)|ক্যামেরার বিকল্প (ডিভাইসের ছবি)|कैमरा विकल्प (उपकरण फ़ोटो)
GPS: waiting for permission…|GPS: অনুমতির অপেক্ষায়…|GPS: अनुमति की प्रतीक्षा…
Getting location…|অবস্থান নেওয়া হচ্ছে…|स्थान प्राप्त हो रहा है…
No site pin configured|কর্মস্থলের পিন নির্ধারিত নেই|कार्यस्थल पिन निर्धारित नहीं
Within site radius|কর্মস্থলের ব্যাসার্ধের মধ্যে|कार्यस्थल त्रिज्या के भीतर
Outside site radius|কর্মস্থলের ব্যাসার্ধের বাইরে|कार्यस्थल त्रिज्या के बाहर
Burgundy|বার্গান্ডি|बरगंडी
Midnight|মিডনাইট|मिडनाइट
Emerald|এমেরাল্ড|एमराल्ड
Coral|কোরাল|कोरल
Indigo|ইন্ডিগো|इंडिगो
Teal|টিল|टील
Copper|কপার|कॉपर
Plum|প্লাম|प्लम
Slate|স্লেট|स्लेट
Forest|ফরেস্ট|फॉरेस्ट
Active jobs|সক্রিয় কাজ|सक्रिय कार्य
Review and support trusted field operations.|মাঠ পর্যায়ের কাজ পর্যালোচনা ও সহায়তা করুন।|विश्वसनीय फील्ड संचालन की समीक्षा और सहायता करें।
A new request will be created for fresh quotation, assignment and stock snapshot.|নতুন দর, বরাদ্দ ও স্টক স্ন্যাপশটের জন্য নতুন অনুরোধ তৈরি হবে।|नए कोटेशन, आवंटन और स्टॉक स्नैपशॉट के लिए नया अनुरोध बनेगा।
Balaji NextGen Solutions will review the estimate and send a final quote before staff assignment.|Balaji NextGen Solutions অনুমান পর্যালোচনা করে কর্মী নির্ধারণের আগে চূড়ান্ত দর পাঠাবে।|Balaji NextGen Solutions अनुमान की समीक्षा करके आवंटन से पहले अंतिम कोटेशन भेजेगा।
Book quantities are hidden until owner review.|মালিকের পর্যালোচনা পর্যন্ত বইয়ের পরিমাণ গোপন।|मालिक की समीक्षा तक बही मात्रा छिपी रहेगी।
CSV template|CSV টেমপ্লেট|CSV टेम्पलेट
CSV, Tally XML or StockPro JSON export. Map the two external systems by source label.|CSV, Tally XML বা StockPro JSON এক্সপোর্ট। উৎসের নাম দিয়ে বাহ্যিক সিস্টেম ম্যাপ করুন।|CSV, Tally XML या StockPro JSON निर्यात। स्रोत नाम से बाहरी सिस्टम मैप करें।
Confirm company and quantities before replacing matching book stock.|সংশ্লিষ্ট বইয়ের স্টক বদলানোর আগে কোম্পানি ও পরিমাণ নিশ্চিত করুন।|मेल खाते बही स्टॉक बदलने से पहले कंपनी और मात्रा की पुष्टि करें।
Find item|আইটেম খুঁজুন|आइटम खोजें
Location map|অবস্থানের মানচিত্র|स्थान का नक्शा
On this PC, open the correct company and enable Tally port 9000.|এই কম্পিউটারে সঠিক কোম্পানি খুলুন এবং Tally পোর্ট 9000 চালু করুন।|इस कंप्यूटर पर सही कंपनी खोलें और Tally पोर्ट 9000 चालू करें।
Other software / existing stock|অন্য সফটওয়্যার / বিদ্যমান স্টক|अन्य सॉफ़्टवेयर / मौजूदा स्टॉक
Other software A|অন্য সফটওয়্যার A|अन्य सॉफ़्टवेयर A
Other software B|অন্য সফটওয়্যার B|अन्य सॉफ़्टवेयर B
Photo assistance detects readable barcodes only; confirm actual quantity manually.|ছবি থেকে শুধু পাঠযোগ্য বারকোড শনাক্ত হয়; ম্যানুয়ালি আসল পরিমাণ নিশ্চিত করুন।|फ़ोटो सहायता केवल पढ़ने योग्य बारकोड पहचानती है; वास्तविक मात्रा स्वयं पुष्टि करें।
Preview import|ইম্পোর্ট প্রিভিউ|आयात पूर्वावलोकन
Read and preview|পড়ুন ও প্রিভিউ দেখুন|पढ़ें और पूर्वावलोकन देखें
Read-only Tally connection. Import updates matching SKU/location; unlisted stock is preserved. Physical counts never overwrite books automatically.|Tally শুধু পড়ার সংযোগ। ইম্পোর্ট সংশ্লিষ্ট SKU/অবস্থান আপডেট করে; তালিকায় না থাকা স্টক সংরক্ষিত থাকে। ফিজিক্যাল গণনা স্বয়ংক্রিয়ভাবে বইয়ের স্টক বদলায় না।|केवल पढ़ने वाला Tally कनेक्शन। आयात मेल खाते SKU/स्थान अपडेट करता है; सूची से बाहर स्टॉक सुरक्षित रहता है। भौतिक गणना स्वतः बही नहीं बदलती।
TallyPrime — read book stock|TallyPrime — বইয়ের স্টক পড়ুন|TallyPrime — बही स्टॉक पढ़ें
Review and investigate differences; book balances are not changed by approval.|পার্থক্য পর্যালোচনা ও তদন্ত করুন; অনুমোদনে বইয়ের ব্যালেন্স বদলায় না।|अंतर की समीक्षा व जाँच करें; मंजूरी से बही शेष नहीं बदलता।
Scan a product barcode in a photo or enter its SKU manually.|ছবির পণ্যের বারকোড স্ক্যান করুন বা SKU হাতে লিখুন।|फ़ोटो में उत्पाद बारकोड स्कैन करें या SKU मैनुअल दर्ज करें।
Do not upload real identity or banking information in demo mode. Upload masked/redacted versions only.|ডেমোতে আসল পরিচয় বা ব্যাংক তথ্য আপলোড করবেন না। শুধু তথ্য ঢাকা নথি দিন।|डेमो में वास्तविक पहचान या बैंक जानकारी अपलोड न करें। केवल मास्क की हुई प्रतियाँ दें।
Use masked/redacted proofs only; no full Aadhaar or account number is required. Client owners can see your work ID and photo, not your identity or bank proofs.|শুধু তথ্য ঢাকা প্রমাণ ব্যবহার করুন; সম্পূর্ণ আধার বা অ্যাকাউন্ট নম্বর লাগবে না। মালিক কাজের আইডি ও ছবি দেখতে পারেন, পরিচয় বা ব্যাংক প্রমাণ নয়।|केवल संवेदनशील जानकारी हटाए प्रमाण दें; पूरा आधार या खाता नंबर आवश्यक नहीं। मालिक आपका कार्य आईडी और फ़ोटो देख सकते हैं, पहचान या बैंक प्रमाण नहीं।
After one month, request clothing, a water bottle or a bag.|এক মাস পর পোশাক, জলের বোতল বা ব্যাগের অনুরোধ করুন।|एक महीने बाद कपड़े, पानी की बोतल या बैग माँगें।
Choose full payment or four instalments in your request; no automatic deduction until terms are approved.|সম্পূর্ণ পেমেন্ট বা চার কিস্তি বেছে নিন; শর্ত অনুমোদিত না হওয়া পর্যন্ত স্বয়ংক্রিয় কাটতি নেই।|पूरा भुगतान या चार किश्तें चुनें; शर्तें मंजूर होने तक स्वतः कटौती नहीं होगी।
Six months: reward review. One year: optional accidental insurance interest.|ছয় মাস: পুরস্কার পর্যালোচনা। এক বছর: ঐচ্ছিক দুর্ঘটনা বিমার আগ্রহ।|छह महीने: पुरस्कार समीक्षा। एक वर्ष: वैकल्पिक दुर्घटना बीमा में रुचि।
Coverage and cost require separate confirmation. No automatic deduction.|কভারেজ ও খরচ আলাদা করে নিশ্চিত করতে হবে। স্বয়ংক্রিয় কাটতি নেই।|कवरेज और लागत की अलग पुष्टि ज़रूरी है। स्वतः कटौती नहीं होगी।
Only mark paid after successful transfer outside the app.|অ্যাপের বাইরে সফল ট্রান্সফারের পরেই পরিশোধিত হিসেবে চিহ্নিত করুন।|ऐप के बाहर सफल ट्रांसफ़र के बाद ही भुगतान दर्ज करें।
Only record money actually received. No payment will be initiated by this app.|শুধু বাস্তবে প্রাপ্ত টাকা রেকর্ড করুন। অ্যাপ থেকে পেমেন্ট শুরু হবে না।|केवल वास्तव में प्राप्त राशि दर्ज करें। ऐप से भुगतान शुरू नहीं होगा।
Approve 3% only after checking weekly attendance, timeliness and completed visits.|সাপ্তাহিক উপস্থিতি, সময়ানুবর্তিতা ও সম্পন্ন ভিজিট যাচাই করে ৩% অনুমোদন দিন।|साप्ताहिक उपस्थिति, समयपालन और पूर्ण दौरे जाँचकर ही 3% मंजूर करें।
Record the outcome of a consensual call. Live video calling is not connected in this version.|সম্মতিসহ কলের ফল রেকর্ড করুন। এই সংস্করণে লাইভ ভিডিও কল সংযুক্ত নয়।|सहमति वाली कॉल का परिणाम दर्ज करें। इस संस्करण में लाइव वीडियो कॉल जुड़ी नहीं है।
Estimate components (₹), subject to final admin quote.|আনুমানিক উপাদান (₹), প্রশাসকের চূড়ান্ত দর সাপেক্ষে।|अनुमान घटक (₹), प्रशासक के अंतिम कोटेशन के अधीन।
Suggested rewards: Bronze → Silver → Gold → Platinum → Diamond. Coupons, recharge, gifts and Diamond earphones are subject to manager approval, not guaranteed.|প্রস্তাবিত পুরস্কার: ব্রোঞ্জ → সিলভার → গোল্ড → প্ল্যাটিনাম → ডায়মন্ড। কুপন, রিচার্জ, উপহার ও ইয়ারফোন ম্যানেজারের অনুমোদন সাপেক্ষে।|प्रस्तावित पुरस्कार: कांस्य → रजत → स्वर्ण → प्लैटिनम → डायमंड। कूपन, रीचार्ज, उपहार और ईयरफ़ोन प्रबंधक की मंजूरी पर निर्भर हैं।
fixed|নির্দিষ্ট|निश्चित
satisfaction|সন্তুষ্টি|संतुष्टि
weekly|সাপ্তাহিক|साप्ताहिक
undecided|অনির্ধারিত|अनिर्णीत
company allocation|কোম্পানির অংশ|कंपनी का हिस्सा
In|প্রবেশ|प्रवेश
Out|প্রস্থান|प्रस्थान
Check-in evidence|চেক-ইন প্রমাণ|चेक-इन प्रमाण
Check-out evidence|চেক-আউট প্রমাণ|चेक-आउट प्रमाण
Open stamped photo|স্ট্যাম্প করা ছবি দেখুন|मुद्रित फ़ोटो देखें
Review status|পর্যালোচনার অবস্থা|समीक्षा स्थिति
Payment|পেমেন্ট|भुगतान
Verification|যাচাই|सत्यापन
Category|বিভাগ|श्रेणी
Last sync|শেষ সিঙ্ক|अंतिम सिंक
Support ticket|সহায়তা টিকিট|सहायता टिकट
Full payment|সম্পূর্ণ পেমেন্ট|पूरा भुगतान
Recharge coupon|রিচার্জ কুপন|रीचार्ज कूपन
Gift coupon|গিফট কুপন|गिफ्ट कूपन
Service milestone gift|সেবা মাইলফলকের উপহার|सेवा मील का पत्थर उपहार
Diamond earphones|ডায়মন্ড ইয়ারফোন|डायमंड ईयरफ़ोन
Respect all workers and clients. No abusive conduct, harassment, illegal activity, political or religious campaigning at work. No unauthorized sharing of client data, staff IDs, or documents. Report concerns through Support. An account hold requires a documented review.|সব কর্মী ও ক্লায়েন্টকে সম্মান করুন। কর্মক্ষেত্রে অপমান, হয়রানি, বেআইনি কাজ বা রাজনৈতিক বা ধর্মীয় প্রচার নয়। অনুমতি ছাড়া ক্লায়েন্ট তথ্য, কর্মী আইডি বা নথি শেয়ার নয়। সমস্যা সহায়তায় জানান। অ্যাকাউন্ট স্থগিতে নথিবদ্ধ পর্যালোচনা প্রয়োজন।|सभी कर्मचारियों और ग्राहकों का सम्मान करें। कार्यस्थल पर दुर्व्यवहार, उत्पीड़न, अवैध गतिविधि या राजनीतिक या धार्मिक प्रचार नहीं। बिना अनुमति ग्राहक डेटा, कर्मचारी आईडी या दस्तावेज़ साझा न करें। समस्याएँ सहायता में दर्ज करें। खाता स्थगित करने के लिए दर्ज समीक्षा आवश्यक है।
This workspace records on-device GPS evidence only during check-in/check-out. Do not store personal documents here until your production privacy, security and consent requirements are reviewed. Electronic terms and commercial policies are draft.|এই কর্মক্ষেত্রে শুধু চেক-ইন/আউটের সময় ডিভাইস GPS প্রমাণ রেকর্ড হয়। উৎপাদনের গোপনীয়তা, নিরাপত্তা ও সম্মতির শর্ত পর্যালোচনা না হওয়া পর্যন্ত আসল ব্যক্তিগত নথি রাখবেন না। ইলেকট্রনিক শর্ত ও বাণিজ্যিক নীতি খসড়া।|इस कार्यक्षेत्र में केवल चेक-इन/आउट पर उपकरण GPS प्रमाण दर्ज होता है। प्रोडक्शन गोपनीयता, सुरक्षा और सहमति की समीक्षा तक वास्तविक व्यक्तिगत दस्तावेज़ न रखें। इलेक्ट्रॉनिक शर्तें और व्यावसायिक नीतियाँ मसौदा हैं।`;
for(const row of TRANSLATION_ROWS.split('\n')){let [en,bn,hi]=row.split('|');if(en&&bn&&hi)TRANSLATIONS.set(en,{bn,hi})}
function translateText(value,language){let text=String(value??'');if(language==='en'||!LANGUAGES[language])return text;let trim=text.trim(),v=TRANSLATIONS.get(trim)?.[language];if(v)return text.replace(trim,v);
 // Bounded, explicit patterns for labels with variable numbers or status words.
 const patterns=[
 [/^Welcome, (.+)$/,m=>TRANSLATIONS.get('Welcome')[language]+', '+m[1]],
 [/^(Return ETA|Return overdue) · (\d+) min$/,m=>TRANSLATIONS.get(m[1])[language]+' · '+m[2]+(language==='bn'?' মিনিট':' मिनट')],
 [/^Page (\d+) \/ (\d+)$/,m=>TRANSLATIONS.get('Page')[language]+' '+m[1]+' / '+m[2]],
 [/^(\d+) per page$/,m=>m[1]+' '+TRANSLATIONS.get('per page')[language]],
 [/^Showing (\d+[–-]\d+) of (\d+)$/,m=>language==='bn'?m[2]+' এর মধ্যে '+m[1]+' দেখানো হচ্ছে':m[2]+' में से '+m[1]+' दिखा रहे हैं'],
 [/^(\d+) records$/,m=>m[1]+' '+TRANSLATIONS.get('records')[language]],
 [/^(\d+) job records$/,m=>m[1]+' '+(language==='bn'?'কাজের রেকর্ড':'कार्य रिकॉर्ड')],
 [/^(Free|Assigned|En route|At site|Returning|Unavailable|Not verified|Hold \/ blocked) staff$/,m=>TRANSLATIONS.get(m[1])[language]+' '+TRANSLATIONS.get('Staff')[language]],
 [/^(Visit|Staff detail) · (.+)$/,m=>TRANSLATIONS.get(m[1])[language]+' · '+m[2]],
 [/^(.*) · detailed view$/,m=>translateText(m[1],language)+(language==='bn'?' · বিস্তারিত':' · विस्तृत दृश्य')],
 [/^(‹ |« |)(First|Last|Prev|Next|Previous staff|Next staff)( ›| »|)$/,m=>m[1]+TRANSLATIONS.get(m[2])[language]+m[3]],
 [/^(Manager|Fleet coach|Client|Expected finish|Stage started|Travel|Current mode|Available|Date|Status|Reference|In|Out):\s*(.*)$/,m=>(TRANSLATIONS.get(m[1])?.[language]||m[1])+': '+translateText(m[2],language)],
 [/^● (ONLINE|OFFLINE)$/,m=>'● '+TRANSLATIONS.get(m[1])[language]]
 ];for(const [re,fn] of patterns){let m=trim.match(re);if(m)return text.replace(trim,fn(m))}return text;
}

// V2.8 storage directory and location-wise counting.
for(const row of `Storage locations|স্টোরেজ লোকেশনসমূহ|भंडारण स्थान
Storage location|স্টোরেজ লোকেশন|भंडारण स्थान
Add storage location|স্টোরেজ লোকেশন যোগ করুন|भंडारण स्थान जोड़ें
Warehouse / shop|গুদাম / দোকান|गोदाम / दुकान
Block / zone|ব্লক / জোন|ब्लॉक / ज़ोन
Rack|র‍্যাক|रैक
Shelf|তাক|शेल्फ़
Bin|বিন|बिन
Rack / block view|র‍্যাক / ব্লক ভিউ|रैक / ब्लॉक दृश्य
All locations|সব লোকেশন|सभी स्थान
Search item / SKU / block / rack|পণ্য / SKU / ব্লক / র‍্যাক খুঁজুন|आइटम / SKU / ब्लॉक / रैक खोजें
Matching stock lines|মিলে যাওয়া স্টক লাইন|मिलती स्टॉक लाइनें
View stock|স্টক দেখুন|स्टॉक देखें
Source location|উৎস লোকেশন|स्रोत स्थान
Source / free-text location|উৎস / নিজস্ব লোকেশন|स्रोत / अपना स्थान
Use existing / free-text location|বিদ্যমান / নিজস্ব লোকেশন ব্যবহার করুন|मौजूदा / अपना स्थान उपयोग करें
Create a location once and reuse it for multiple products.|একবার লোকেশন তৈরি করে বহু পণ্যে ব্যবহার করুন।|एक बार स्थान बनाकर कई उत्पादों में उपयोग करें।
No storage locations match your search.|আপনার অনুসন্ধানে কোনো স্টোরেজ লোকেশন নেই।|आपकी खोज में कोई भंडारण स्थान नहीं मिला।
Movement history|স্টক চলাচলের ইতিহাস|स्टॉक आवाजाही इतिहास
From / location|উৎস / লোকেশন|से / स्थान
To location|গন্তব্য লোকেশন|गंतव्य स्थान
Destination location|গন্তব্য লোকেশন|गंतव्य स्थान
Rack transfer|র‍্যাক স্থানান্তর|रैक ट्रांसफ़र
Transfer quantity|স্থানান্তরের পরিমাণ|ट्रांसफ़र मात्रा
Available stock|উপলব্ধ স্টক|उपलब्ध स्टॉक
Transfers do not change total stock.|স্থানান্তরে মোট স্টক বদলায় না।|ट्रांसफ़र से कुल स्टॉक नहीं बदलता।
Create another storage location first|আগে অন্য স্টোরেজ লোকেশন তৈরি করুন|पहले दूसरा भंडारण स्थान बनाएं
External book stock stays unchanged. Assign one physical location for reference; split stock in the source system.|বাইরের সফটওয়্যারের বুক স্টক অপরিবর্তিত থাকবে। রেফারেন্সের জন্য একটি লোকেশন দিন; ভাগ করতে উৎস সফটওয়্যার ব্যবহার করুন।|बाहरी सॉफ्टवेयर का बुक स्टॉक नहीं बदलेगा। संदर्भ के लिए एक स्थान दें; विभाजन स्रोत सिस्टम में करें।
Use rack transfer to move stock to another registered location|অন্য নিবন্ধিত লোকেশনে স্টক নিতে র‍্যাক স্থানান্তর ব্যবহার করুন|दूसरे पंजीकृत स्थान पर स्टॉक ले जाने के लिए रैक ट्रांसफ़र करें
Create a storage location from Inventory to use rack and bin tracking.|র‍্যাক ও বিন ট্র্যাক করতে ইনভেন্টরি থেকে স্টোরেজ লোকেশন তৈরি করুন।|रैक और बिन ट्रैक करने के लिए इन्वेंटरी में भंडारण स्थान बनाएं।
Counted|গণনা সম্পন্ন|गिनती पूरी
Count status|গণনার অবস্থা|गिनती की स्थिति
Location progress|লোকেশনের অগ্রগতি|स्थान की प्रगति
No matching stock lines|মিলে যাওয়া স্টক লাইন নেই|मिलती स्टॉक लाइनें नहीं मिलीं
No exact SKU in selected location|নির্বাচিত লোকেশনে সঠিক SKU নেই|चुने स्थान में सटीक SKU नहीं मिला
Storage location already exists|স্টোরেজ লোকেশন ইতিমধ্যে আছে|भंडारण स्थान पहले से है
Storage location not found for this client|এই ক্লায়েন্টের স্টোরেজ লোকেশন পাওয়া যায়নি|इस ग्राहक का भंडारण स्थान नहीं मिला
Select a different destination|অন্য গন্তব্য বেছে নিন|दूसरा गंतव्य चुनें
Transfer|স্থানান্তর|ट्रांसफ़र
Receipt|প্রাপ্তি|प्राप्ति
Issue|ইস্যু|जारी
Opening|প্রারম্ভিক|प्रारंभिक
Adjustment|সমন্বয়|समायोजन
Location assignment|লোকেশন বরাদ্দ|स्थान आवंटन
Warehouse / shop is required|গুদাম / দোকান আবশ্যক|गोदाम / दुकान आवश्यक है`.split('\n')){const [en,bn,hi]=row.split('|');TRANSLATIONS.set(en,{bn,hi});}

for(const row of `Business OS sync|বিজনেস OS সিঙ্ক|बिज़नेस OS सिंक
Business OS client ID|বিজনেস OS ক্লায়েন্ট আইডি|बिज़नेस OS क्लाइंट आईडी
Business OS website origin|বিজনেস OS ওয়েবসাইট অরিজিন|बिज़नेस OS वेबसाइट ओरिजिन
Connected|সংযুক্ত|कनेक्टेड
Disabled / expired|বন্ধ / মেয়াদ শেষ|बंद / समाप्त
Synced stock lines|সিঙ্ক হওয়া স্টক লাইন|सिंक हुई स्टॉक लाइनें
Missing from latest sync|শেষ সিঙ্কে অনুপস্থিত|नवीनतम सिंक में अनुपस्थित
Generate connection key|সংযোগ কী তৈরি করুন|कनेक्शन की बनाएं
Disable connection|সংযোগ বন্ধ করুন|कनेक्शन बंद करें
Copy the client ID and website origin from Business OS. A new connection key replaces the old key and expires after 30 days.|বিজনেস OS থেকে ক্লায়েন্ট আইডি ও ওয়েবসাইট অরিজিন কপি করুন। নতুন কী পুরনো কী বদলে দেবে এবং ৩০ দিনে মেয়াদ শেষ হবে।|बिज़नेस OS से क्लाइंट आईडी और वेबसाइट ओरिजिन कॉपी करें। नई की पुरानी की बदल देगी और 30 दिन में समाप्त होगी।
InvenNex connection key|InvenNex সংযোগ কী|InvenNex कनेक्शन की
InvenNex app URL|InvenNex অ্যাপ URL|InvenNex ऐप URL
Connection key|সংযোগ কী|कनेक्शन की
Copy key|কী কপি করুন|की कॉपी करें
Copy this key now. It will not be shown again. Enter it only in your own Business OS app.|এখনই কী কপি করুন। এটি পুনরায় দেখানো হবে না। শুধু নিজের বিজনেস OS অ্যাপে দিন।|अभी यह की कॉपी करें। दोबारा नहीं दिखाई जाएगी। इसे केवल अपने बिज़नेस OS ऐप में डालें।
Disable this connection? Existing stock remains unchanged.|সংযোগ বন্ধ করবেন? বিদ্যমান স্টক অপরিবর্তিত থাকবে।|कनेक्शन बंद करें? मौजूदा स्टॉक नहीं बदलेगा।
Missing from latest sync — last balance retained|শেষ সিঙ্কে অনুপস্থিত — আগের ব্যালেন্স রাখা হয়েছে|नवीनतम सिंक में अनुपस्थित — पिछला बैलेंस रखा गया
Some Business OS items are missing from the latest snapshot. Their last balance is retained.|কিছু বিজনেস OS পণ্য শেষ সিঙ্কে নেই। তাদের আগের ব্যালেন্স রাখা হয়েছে।|कुछ बिज़नेस OS आइटम नवीनतम स्नैपशॉट में नहीं हैं। उनका पिछला बैलेंस रखा गया है।
Business OS book stock|বিজনেস OS বুক স্টক|बिज़नेस OS बुक स्टॉक`.split('\n')){const [en,bn,hi]=row.split('|');TRANSLATIONS.set(en,{bn,hi});}
for(const row of `Mobile / Email / Employee Code|মোবাইল / ইমেল / কর্মী কোড|मोबाइल / ईमेल / कर्मचारी कोड
Remember login|লগইন মনে রাখুন|लॉगिन याद रखें
Login code|লগইন কোড|लॉगिन कोड
Registered login mobile|নিবন্ধিত লগইন মোবাইল|पंजीकृत लॉगिन मोबाइल
Manage account login mobile|অ্যাকাউন্টের লগইন মোবাইল পরিচালনা|खाता लॉगिन मोबाइल प्रबंधन
Set mobile|মোবাইল সেট করুন|मोबाइल सेट करें
Scan QR|QR স্ক্যান করুন|QR स्कैन करें
Customer QR|গ্রাহক QR|ग्राहक QR`.split('\n')){const [en,bn,hi]=row.split('|');TRANSLATIONS.set(en,{bn,hi});}
for(const row of `Industry stock workspace|শিল্পভিত্তিক স্টক ওয়ার্কস্পেস|उद्योग आधारित स्टॉक कार्यक्षेत्र
Choose industry|শিল্প নির্বাচন করুন|उद्योग चुनें
Select industry|শিল্প নির্বাচন করুন|उद्योग चुनें
Original four-item training workspace|মূল চার-পণ্যের প্রশিক্ষণ ওয়ার্কস্পেস|मूल चार-आइटम प्रशिक्षण कार्यक्षेत्र
DEMO · SAMPLE DATA|ডেমো · নমুনা তথ্য|डेमो · नमूना डेटा
Demo Tally sync|ডেমো Tally সিঙ্ক|डेमो Tally सिंक
Read sample Tally stock|নমুনা Tally স্টক পড়ুন|नमूना Tally स्टॉक पढ़ें
Demo Tally stock preview|ডেমো Tally স্টক প্রিভিউ|डेमो Tally स्टॉक पूर्वावलोकन
Confirm demo sync|ডেমো সিঙ্ক নিশ্চিত করুন|डेमो सिंक की पुष्टि करें
Demo industry loaded|ডেমো শিল্প লোড হয়েছে|डेमो उद्योग लोड हुआ
Category|বিভাগ|श्रेणी
All categories|সব বিভাগ|सभी श्रेणियाँ
All stock|সব স্টক|सभी स्टॉक
Low stock|কম স্টক|कम स्टॉक
Out of stock|স্টক নেই|स्टॉक समाप्त
Mixed sources|মিশ্র উৎস|मिश्रित स्रोत
Uncategorised|অবিভাগীয়|अवर्गीकृत
Open inventory|ইনভেন্টরি খুলুন|इन्वेंट्री खोलें
Demo centre|ডেমো কেন্দ্র|डेमो केंद्र
Select a demo industry first|প্রথমে ডেমো শিল্প নির্বাচন করুন|पहले डेमो उद्योग चुनें
Select an industry to load its catalogue.|ক্যাটালগ লোড করতে একটি শিল্প নির্বাচন করুন।|कैटलॉग लोड करने के लिए उद्योग चुनें।`.split('\n')){const [en,bn,hi]=row.split('|');TRANSLATIONS.set(en,{bn,hi});}
for(const row of `Sales Desk|বিক্রয় ডেস্ক|बिक्री डेस्क
Hire Staff|কর্মী নিয়োগ|स्टाफ़ सहायता
My shifts|আমার শিফট|मेरी शिफ्ट
Staffing reviews|কর্মী কাজ পর্যালোচনা|स्टाफ़ कार्य समीक्षा
Balaji Services|বালাজি পরিষেবা|बालाजी सेवाएँ
Quotation|দরপত্র|कोटेशन
Customer order|গ্রাহকের অর্ডার|ग्राहक ऑर्डर
Proforma invoice|প্রোফর্মা ইনভয়েস|प्रोफॉर्मा इनवॉइस
New quotation|নতুন দরপত্র|नया कोटेशन
New customer order|নতুন গ্রাহক অর্ডার|नया ग्राहक ऑर्डर
Print / Save PDF|প্রিন্ট / PDF সংরক্ষণ|प्रिंट / PDF सेव करें
Request staff|কর্মীর অনুরোধ|स्टाफ़ अनुरोध
Staffing rate card|কর্মী পরিষেবার দর|स्टाफ़ सेवा दर
Request temporary staffing|অস্থায়ী কর্মীর অনুরোধ|अस्थायी स्टाफ़ अनुरोध
Document register|নথির রেজিস্টার|दस्तावेज़ रजिस्टर
Print quotation|দরপত্র প্রিন্ট|कोटेशन प्रिंट
Generate proforma invoice|প্রোফর্মা ইনভয়েস তৈরি|प्रोफॉर्मा इनवॉइस बनाएँ
Create customer order|গ্রাহকের অর্ডার তৈরি|ग्राहक ऑर्डर बनाएँ`.split('\n')){const [en,bn,hi]=row.split('|');TRANSLATIONS.set(en,{bn,hi});}
