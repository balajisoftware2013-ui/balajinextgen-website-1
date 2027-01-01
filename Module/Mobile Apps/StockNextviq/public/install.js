'use strict';
/* Browser installation only. No account information, tokens, or data cached. */
(() => {
  const dict={
    en:{install:'Install StockNextviq App',installed:'StockNextviq is running as an app.',title:'Install StockNextviq',android:'On Android, open this secure page in Chrome or another supported browser. Open the browser menu and select Install app or Add to Home screen, then confirm.',ios:'On iPhone, open this page in Safari, tap Share, then Add to Home Screen.',desktop:'In Chrome or Edge, use the browser menu to install this site as an app if available.',secure:'Installation requires HTTPS (or localhost on this device). Contact your administrator for the secure application URL.',done:'Close',declined:'Installation was not completed. You can try again from the browser menu.'},
    bn:{install:'StockNextviq অ্যাপ ইনস্টল করুন',installed:'StockNextviq অ্যাপ হিসেবে চলছে।',title:'StockNextviq ইনস্টল করুন',android:'অ্যান্ড্রয়েডে Chrome বা সমর্থিত ব্রাউজারে এই নিরাপদ পেজ খুলুন। ব্রাউজার মেনু থেকে Install app বা Add to Home screen নির্বাচন করে নিশ্চিত করুন।',ios:'iPhone-এ Safari থেকে Share এবং Add to Home Screen নির্বাচন করুন।',desktop:'Chrome বা Edge ব্রাউজারের মেনু থেকে অ্যাপ ইনস্টল করুন।',secure:'ইনস্টলেশনের জন্য HTTPS প্রয়োজন। নিরাপদ লিংকের জন্য অ্যাডমিনের সঙ্গে যোগাযোগ করুন।',done:'বন্ধ করুন',declined:'ইনস্টল সম্পন্ন হয়নি। ব্রাউজার মেনু থেকে আবার চেষ্টা করুন।'},
    hi:{install:'StockNextviq ऐप इंस्टॉल करें',installed:'StockNextviq ऐप के रूप में चल रहा है।',title:'StockNextviq इंस्टॉल करें',android:'Android पर Chrome या समर्थित ब्राउज़र में यह सुरक्षित पेज खोलें। ब्राउज़र मेनू में Install app या Add to Home screen चुनें और पुष्टि करें।',ios:'iPhone पर Safari में Share और Add to Home Screen चुनें।',desktop:'Chrome या Edge में ब्राउज़र मेनू से ऐप इंस्टॉल करें।',secure:'इंस्टॉलेशन के लिए HTTPS आवश्यक है। सुरक्षित लिंक के लिए एडमिन से संपर्क करें।',done:'बंद करें',declined:'इंस्टॉलेशन पूरा नहीं हुआ। ब्राउज़र मेनू से फिर प्रयास करें।'}
  };
  let pending=null,installed=false;
  const words=()=>dict[document.documentElement.lang]||dict.en;
  const standalone=()=>installed||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function instructions(message){
    const w=words(),ua=navigator.userAgent||'';
    const d=document.createElement('dialog');d.className='sm-install-dialog';d.setAttribute('data-no-i18n','');
    const h=document.createElement('h2');h.textContent=w.title;
    const p=document.createElement('p');p.textContent=message||(!window.isSecureContext?w.secure:/Android/i.test(ua)?w.android:/iPhone|iPad|iPod/i.test(ua)?w.ios:w.desktop);
    const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=w.done;b.addEventListener('click',()=>d.close());
    d.append(h,p,b);document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
  }
  async function install(){
    if(standalone()){instructions(words().installed);return;}
    if(!pending){instructions();return;}
    const evt=pending;pending=null;
    try{await evt.prompt();const result=await evt.userChoice;if(result.outcome==='accepted'){refresh();}else instructions(words().declined);}catch{instructions();}
  }
  function refresh(){
    document.querySelectorAll('[data-install-slot]').forEach(slot=>{
      let text=standalone()?words().installed:words().install;
      if(slot.dataset.installText===text&&slot.firstChild)return;
      slot.dataset.installText=text;slot.replaceChildren();slot.setAttribute('data-no-i18n','');
      if(standalone()){const p=document.createElement('p');p.className='muted sm-install-status';p.textContent=text;slot.append(p);return;}
      const b=document.createElement('button');b.type='button';b.className='sm-install-button';b.textContent=text;b.addEventListener('click',install);slot.append(b);
    });
  }
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;refresh();});
  window.addEventListener('appinstalled',()=>{installed=true;pending=null;refresh();});
  const begin=()=>{
    const root=document.getElementById('root');if(!root)return;
    new MutationObserver(refresh).observe(root,{childList:true,subtree:true});
    new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    refresh();
    if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else begin();
})();
