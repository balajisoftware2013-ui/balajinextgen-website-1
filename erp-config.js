/* ============================================================
   BALAJI NEXTGEN ERP — SHARED CONFIGURATION v4.2-FINAL
   erp-config.js  |  Include in EVERY page FIRST

   v4.1: Unwraps { data:{...} } response shape from live GS
         Normalises lowercase user fields → uppercase keys
         PING uses GET to avoid preflight CORS issues
   v4.2: Added PARTTIME, HR, STAFF roles
         SUPER_ADMIN session = 2hrs (security)
         All other roles = 8hrs
         requireLogin redirects to login page (not history.back)
============================================================ */

/* BNX-SESSION-FIX: when the server says "Invalid or expired session" for the token this browser is really using,
   remember it. login.html then shows the login form instead of sending you straight back to the dashboard (the loop). */
(function(){
  if(window.__bnxSessGuard||!window.fetch)return; window.__bnxSessGuard=1;
  var of=window.fetch;
  window.fetch=function(u,o){
    var p=of.apply(this,arguments);
    try{
      if(o&&String(o.method||'').toUpperCase()==='POST'&&/script\.google(usercontent)?\.com/.test(String((u&&u.url)||u))){
        p.then(function(r){ return r.clone().text().then(function(t){
          if(!/invalid or expired session/i.test(String(t).slice(0,600)))return;
          var sent=''; try{sent=JSON.parse(o.body).sessionToken||'';}catch(e){}
          if(sent&&sent===localStorage.getItem('ERP_SESSION'))localStorage.setItem('ERP_SESSION_DEAD','1');
        }); }).catch(function(){});
      }
    }catch(e){}
    return p;
  };
})();

const ERP_REGISTRY_SHEET_ID   = '1FuNJ_XejE2ekYTnk71wXVZ79hRJgu7pmIA6fuE-Iu7I';
const ERP_REGISTRY_SHEET_NAME = 'TEMPLATE_REGISTRY';

const ERP_FALLBACK_API = 'https://script.google.com/macros/s/AKfycbxYC6C2ltrcupaEexLJlvoJkISnAtgqE2p_o2KUInn1TaFh4IA2hQeq7cC9Q9ceFrOx/exec';


// Shared endpoint routing. Defaults match the supplied restaurant dashboard.
// A saved deployment ID is used only when it is syntactically valid.
const ERP_API_ENDPOINTS = (function(){
  function url(key,fallback){try{var id=localStorage.getItem(key);if(/^AKfycb[A-Za-z0-9_-]{20,}$/.test(id||''))return 'https://script.google.com/macros/s/'+id+'/exec';}catch(e){}return fallback;}
  return {V2_AUTH:url('bnx_api_auth',ERP_FALLBACK_API),
    V2_CORE:url('bnx_api_core','https://script.google.com/macros/s/AKfycbwHdqrP4IvuVD2ZkupNybrEkiXu3kmuI6-tQoiHgYxoqr1KgUupeFsi3PIoFEbuv6XA/exec')};
})();
window.ERP_API_ENDPOINTS=ERP_API_ENDPOINTS;

const ERP_KEYS = {
  USER:    'ERP_USER',
  SESSION: 'ERP_SESSION',
  ROLE:    'ERP_ROLE',
  CLIENT:  'ERP_CLIENT',
  EXPIRY:  'ERP_EXPIRY',
};

const ROLE_DASHBOARD = {
  SUPER_ADMIN  : 'Dashboard/admin/super-admin-dashboard.html',
  DEVELOPER    : 'Dashboard/admin/super-admin-dashboard.html',
  OWNER        : 'Dashboard/owner-dashboard.html',
  ADMIN        : 'welcome.html',
  /* PASS #33 FIX ("manager view then only reservation others not
     allow"): MANAGER had a ROLE_DASHBOARD entry (manager-dashboard.html)
     but was NOT in FIXED_ROLE_DASHBOARDS below -- same exact
     silent-fallthrough bug already found and fixed for CAPTAIN in PASS
     #28. getTargetDashboard() does `industryDash || ROLE_DASHBOARD[role]`,
     and a RESTAURANT-industry client always resolves industryDash to
     'welcome.html' for any role not listed in FIXED_ROLE_DASHBOARDS --
     so every Manager login has actually been landing on welcome.html,
     never on manager-dashboard.html at all. If welcome.html is a sparse
     landing/onboarding page with limited navigation, that exactly
     explains "only reservation shows, nothing else allowed" -- not a
     permission restriction, a wrong page entirely. Pointed at the same
     real, fully-featured restaurant-dashboard.html every other working
     role (OWNER/CASHIER/CAPTAIN) already uses, rather than the separate
     manager-dashboard.html whose contents were never verified. */
  MANAGER      : 'Dashboard/restaurant/restaurant-dashboard.html',
  ACCOUNTANT   : 'Dashboard/accounts/accounts.html',
  CASHIER      : 'Dashboard/restaurant/restaurant-dashboard.html',
  /* PASS #28 FIX ("Captain Report Dashboard not show"): CAPTAIN is a
     fully real role everywhere ELSE in this system (ALLOWED_ROLES,
     STAFF_ROLES, GET_STAFF_LIST's role filter, the Steward dropdown
     itself lists "Amit Singh (CAPTAIN)") but had NO entry in this map
     at all -- so a Captain login fell through to DEFAULT ('welcome.html',
     the generic marketing/landing page) instead of any real dashboard.
     That's the actual bug: not a report failing to render, but the
     Captain never reaching a page that has reports on it in the first
     place. No dedicated captain-dashboard.html file exists anywhere in
     this codebase to point to -- building one blind risks guessing what
     a Captain specifically needs to see. Routed to the same real,
     data-rich restaurant-dashboard.html CASHIER/OWNER/ADMIN already use
     (KOT, tables, orders, Steward Performance, reports) so a Captain at
     least lands somewhere real today. If Captains need a DIFFERENT set
     of cards/permissions than Cashier sees, that's a follow-up (the
     dashboard already reads ERP_ROLE and could show/hide sections by
     role, same pattern as SIDEBAR_HIDE_BY_INDUSTRY) -- tell me what a
     Captain should and shouldn't see and I'll wire that distinction in. */
  CAPTAIN      : 'Dashboard/restaurant/restaurant-dashboard.html',
  /* PASS #33 FIX ("steward ... chef can't access restaurant dashboard"):
     STEWARD had NO entry anywhere in this map at all -- confirmed by
     reading every key here -- even though STEWARD is this app's actual
     real staff-role name everywhere else (the Steward dropdown, staff
     lists, steward-mobile.html's whole login flow uses STEWARD, not
     WAITER). Every steward login has been falling through to DEFAULT
     the same way CAPTAIN did before PASS #28. CHEF already HAD a real
     entry + a FIXED_ROLE_DASHBOARDS listing, so its routing logic
     itself wasn't broken -- but it pointed at a separate
     chef-dashboard.html whose existence was never confirmed (same
     unverified-file risk CAPTAIN had with a nonexistent
     captain-dashboard.html). Both now point at the same real,
     fully-audited restaurant-dashboard.html instead. */
  STEWARD      : 'Dashboard/restaurant/restaurant-dashboard.html',
  CHEF         : 'Dashboard/restaurant/chef-dashboard.html',
  /* NEW ("when login then direct open chef dashboard if assistant chef"):
     kept SEPARATE from CHEF above on purpose — CHEF still shares
     restaurant-dashboard.html with the rest of floor/kitchen staff, but
     ASSISTANT_CHEF gets the dedicated, simplified chef-dashboard.html
     (see the FIXED_ROLE_DASHBOARDS entry below for why listing it here
     alone isn't enough). Path assumed to match chef-dashboard.html's
     sibling files — correct if the real file lives elsewhere. */
  ASSISTANT_CHEF: 'Dashboard/restaurant/chef-dashboard.html',
  /* NEW 2026-10-08 ("social media login direct same open"): both social-media roles land
     straight on the restaurant dashboard's Settings page (Customer QR Promotion / Menu),
     no welcome selector. The dashboard itself limits them to the menu + promotion panels. */
  SOCIAL_MEDIA_MANAGER  : 'Dashboard/restaurant/restaurant-dashboard.html#settings',
  SOCIAL_MEDIA_EXECUTIVE: 'Dashboard/restaurant/restaurant-dashboard.html#settings',
  WAITER       : 'Dashboard/employee-dashboard.html',
  STORE_MANAGER: 'Dashboard/inventory/inventory.html',
  STORE_HELPER : 'Dashboard/inventory/inventory.html',
  CEO          : 'Dashboard/Ceo-dashboard.html',
  MD           : 'Dashboard/owner-dashboard.html',
  CLIENT       : 'welcome.html',
  DEMO         : 'welcome.html',
  ACCT         : 'Dashboard/balaji-staff-portal.html',
  PARTTIME     : 'Dashboard/employee-dashboard.html',
  STAFF        : 'Dashboard/employee-dashboard.html',
  HR           : 'Dashboard/manager-dashboard.html',
  SUPERVISOR   : 'Dashboard/manager-dashboard.html',
  DEFAULT      : 'welcome.html',
};

/* ── INDUSTRY-SPECIFIC DASHBOARDS ──────────────────────────────
   Used only for roles that get a "business" dashboard
   (ADMIN, OWNER, MD, CLIENT, DEMO, MANAGER). Cashier/Chef/Waiter
   etc. always go to their ROLE_DASHBOARD above regardless of industry.
   Only map to industries that have a REAL working dashboard file —
   everything else falls back to Dashboard/dashboard.html (common ERP).
   PASS #19 ("industry list, ALL rest pub same category"): Balaji
   supplied the full ~55-code industry taxonomy this system needs to
   recognize. GROUPING (RESTAURANT_DASHBOARD = welcome.html /
   restaurant-dashboard.html, everything else this system has no
   dedicated dashboard built for yet stays DEFAULT):
     - RESTAURANT_GROUP: every food-and-hospitality business type —
       RESTAURANT, RESTAURANT_PUB, BAR, HOTEL, BAKERY, CLOUD_KITCHEN,
       SWEET_SHOP, CATERING — all route to the SAME restaurant dashboard,
       per Balaji's explicit instruction. This is the fix that actually
       matters here: RESTAURANT_PUB specifically (Hashtag Siliguri's own
       real industry type, per DEMO_CLIENT_FALLBACK below) was NOT in
       the old alias map at all, so a client whose real INDUSTRY is
       "RESTAURANT_PUB" was being routed to the generic
       Dashboard/dashboard.html instead of the restaurant-specific one
       this whole suite is built around.
     - RETAIL_GROUP: shop-counter businesses that already fit the
       existing RETAIL dashboard's pattern (sell physical items over a
       counter) — RETAIL, ELECTRONICS, CLOTHING, FOOTWEAR, JEWELLERY,
       GIFT_SHOP, OPTICAL, SPORTS, MEDICAL_STORE.
     - GROCERY_GROUP: SUPERMARKET (existing, unchanged).
     - Everything else Balaji listed (CLINIC/DIAGNOSTIC/HOSPITAL/
       FACTORY/FOOD_PROCESSING/GARMENT_MFG/PLASTIC/PRINTING/FURNITURE/
       DISTRIBUTOR/WHOLESALER/TRANSPORT/COLD_CHAIN/TEA_GARDEN/FARM/
       SEEDS_AGRI/CA_FIRM/ADVOCATE/ARCHITECT/CONSULTANT/EVENT/SCHOOL/
       COACHING/DRIVING_SCHOOL/REAL_ESTATE/CONSTRUCTION/PROPERTY_MGMT/
       AUTO_DEALER/SERVICE_CENTRE/PETROL_PUMP/IT_COMPANY/CYBER_CAFE/
       MOBILE_REPAIR/NBFC/CHIT_FUND/INSURANCE/NGO/COOP/PHARMA_DIST) is
       now explicitly mapped to DEFAULT rather than silently falling
       through an unmatched lookup — same end result today, but explicit
       and ready for a real dashboard to be pointed at any of them later
       without hunting for where its alias needs to go. */
const INDUSTRY_DASHBOARD = {
  RESTAURANT : 'welcome.html',
  CAFE       : 'welcome.html',
  TEA        : 'welcome.html',
  RETAIL     : 'welcome.html',
  GROCERY    : 'welcome.html',
  SUPERMARKET: 'welcome.html',
  DEFAULT    : 'Dashboard/dashboard.html',
};

/* Roles that ALWAYS use ROLE_DASHBOARD (ignore industry) */
const FIXED_ROLE_DASHBOARDS = [
  'CASHIER','CHEF','WAITER','STAFF','PARTTIME','ACCOUNTANT',
  'ACCT','STORE_MANAGER','SUPER_ADMIN','DEVELOPER',
  /* PASS #28 FIX ("Captain Report Dashboard not show"): adding CAPTAIN
     to ROLE_DASHBOARD alone was NOT enough -- getTargetDashboard() does
     `industryDash || ROLE_DASHBOARD[role]`, and _erpResolveIndustryDashboard
     only returns null (deferring to ROLE_DASHBOARD) for roles listed
     HERE. Without this, a Captain's industry would still resolve to
     'welcome.html' via INDUSTRY_DASHBOARD and short-circuit the new
     CAPTAIN entry before it was ever consulted -- same silent-fallthrough
     bug, one layer deeper. */
  'CAPTAIN',
  /* PASS #33 FIX ("steward and captain chef can't access restaurant
     dashboard ... manager view then only reservation others not
     allow"): same one-layer-deeper requirement as CAPTAIN above, now
     applied to STEWARD and MANAGER too -- an entry in ROLE_DASHBOARD
     is not enough by itself, it also has to be listed HERE or industry
     resolution silently overrides it before ROLE_DASHBOARD is ever
     checked. */
  'STEWARD','MANAGER',
  /* NEW ("when login then direct open chef dashboard if assistant
     chef"): same one-layer-deeper requirement as STEWARD/MANAGER/CAPTAIN
     above — without this, ASSISTANT_CHEF's industry would resolve first
     and the ROLE_DASHBOARD entry above would never be consulted. */
  'ASSISTANT_CHEF','STORE_HELPER',
  'SOCIAL_MEDIA_MANAGER','SOCIAL_MEDIA_EXECUTIVE'
];
/* Roles that skip welcome.html and open their dashboard directly. */
const DIRECT_OPEN_ROLES = ['ASSISTANT_CHEF','STORE_HELPER','SOCIAL_MEDIA_MANAGER','SOCIAL_MEDIA_EXECUTIVE'];
/* 2026-10-09: pages a role may NEVER open, whatever the client's Role Access says.
   Social-media roles land straight on the restaurant dashboard Settings (menu + promotion)
   and do not see Reports Hub (sales / finance data). */
const ROLE_HIDDEN_PAGES = {
  SOCIAL_MEDIA_MANAGER  : ['reports','dashboard'],
  SOCIAL_MEDIA_EXECUTIVE: ['reports','dashboard']
};
/* 2026-10-10 ("social media executive / manager — others not allow, only which is given"):
   these roles may open ONLY the restaurant dashboard (Settings → menu + promotion panels) and the Menu Card.
   Any other page that loads erp-config.js and calls ERP.requireLogin()/enforceIndustryAccess() sends them back there. */
const ROLE_LOCKED_PAGES = {
  SOCIAL_MEDIA_MANAGER  : ['restaurant-dashboard','menu-card'],
  SOCIAL_MEDIA_EXECUTIVE: ['restaurant-dashboard','menu-card']
};
function _erpLockedRoleRedirect(role){
  try{
    var ok = ROLE_LOCKED_PAGES[role]; if(!ok) return false;
    var path = window.location.pathname.toLowerCase();
    if (path.endsWith('login.html') || ok.some(function(n){ return path.indexOf(n)>=0; })) return false;
    var prefix = _erpLoginPage().replace(/login\.html$/,'');
    _safeNavigate(prefix + ROLE_DASHBOARD[role]);
    return true;
  }catch(e){ return false; }
}
function _erpNormRole(r){ return (r||'').toString().toUpperCase().trim().replace(/[\s-]+/g,'_'); }

/* Map raw CLIENT_MASTER / USER.INDUSTRY strings → INDUSTRY_DASHBOARD keys.
   Keys are lowercased with WHITESPACE stripped (see _erpResolveIndustry-
   Dashboard's norm below) — underscores are kept as-is, so 'RESTAURANT_PUB'
   normalises to 'restaurant_pub', not 'restaurantpub'. */
const INDUSTRY_ALIAS = {
  // -- Food & Hospitality -> RESTAURANT (same dashboard for all of these) --
  restaurant:'RESTAURANT', food:'RESTAURANT',
  restaurant_pub:'RESTAURANT', pub:'RESTAURANT', bar:'RESTAURANT',
  hotel:'RESTAURANT', bakery:'RESTAURANT', cloud_kitchen:'RESTAURANT',
  cloudkitchen:'RESTAURANT', sweet_shop:'RESTAURANT', sweetshop:'RESTAURANT',
  catering:'RESTAURANT',
  cafe:'CAFE', teacafe:'TEA', tea:'TEA', coffee:'TEA',
  // -- Retail-pattern shops -> RETAIL --
  retail:'RETAIL', store:'RETAIL', shop:'RETAIL',
  electronics:'RETAIL', clothing:'RETAIL', footwear:'RETAIL',
  jewellery:'RETAIL', jewelry:'RETAIL', gift_shop:'RETAIL', giftshop:'RETAIL',
  optical:'RETAIL', sports:'RETAIL', medical_store:'RETAIL', medicalstore:'RETAIL',
  // -- Grocery / supermarket --
  grocery:'GROCERY', supermarket:'SUPERMARKET', kirana:'GROCERY',
  // -- Everything else Balaji listed: no dedicated dashboard yet, explicit
  //    DEFAULT so it's a deliberate mapping, not an unmatched fallthrough --
  pharma_dist:'DEFAULT', clinic:'DEFAULT', diagnostic:'DEFAULT', hospital:'DEFAULT',
  factory:'DEFAULT', food_processing:'DEFAULT', garment_mfg:'DEFAULT',
  plastic:'DEFAULT', printing:'DEFAULT', furniture:'DEFAULT',
  distributor:'DEFAULT', wholesaler:'DEFAULT', transport:'DEFAULT',
  cold_chain:'DEFAULT', tea_garden:'DEFAULT', farm:'DEFAULT', seeds_agri:'DEFAULT',
  ca_firm:'DEFAULT', advocate:'DEFAULT', architect:'DEFAULT', consultant:'DEFAULT',
  event:'DEFAULT', school:'DEFAULT', coaching:'DEFAULT', driving_school:'DEFAULT',
  real_estate:'DEFAULT', construction:'DEFAULT', property_mgmt:'DEFAULT',
  auto_dealer:'DEFAULT', service_centre:'DEFAULT', petrol_pump:'DEFAULT',
  it_company:'DEFAULT', cyber_cafe:'DEFAULT', mobile_repair:'DEFAULT',
  nbfc:'DEFAULT', chit_fund:'DEFAULT', insurance:'DEFAULT', ngo:'DEFAULT', coop:'DEFAULT',
};

function _erpResolveIndustryDashboard(role, industryRaw){
  if (FIXED_ROLE_DASHBOARDS.includes(role)) return null; // use ROLE_DASHBOARD
  const norm = (industryRaw || '').toString().toLowerCase().replace(/\s+/g,'');
  const key  = INDUSTRY_ALIAS[norm] || null;
  return (key && INDUSTRY_DASHBOARD[key]) || INDUSTRY_DASHBOARD.DEFAULT;
}

/* ── SUPER ADMIN CONTROL PANEL OVERRIDES ──────────────────────
   Reads 'erp_control_config' (set from Dashboard/super-admin-
   dashboard.html → Settings → Dashboard Routing Control) and
   patches the routing maps at runtime. No code edits needed
   to change where roles/industries land. */
(function _erpApplyControlOverrides(){
  try{
    const raw = localStorage.getItem('erp_control_config');
    if(!raw) return;
    const cfg = JSON.parse(raw);
    if(cfg.industryRestaurant){
      INDUSTRY_DASHBOARD.RESTAURANT = cfg.industryRestaurant;
      INDUSTRY_DASHBOARD.CAFE       = cfg.industryRestaurant;
      INDUSTRY_DASHBOARD.TEA        = cfg.industryRestaurant;
    }
    if(cfg.industryRetail){
      INDUSTRY_DASHBOARD.RETAIL      = cfg.industryRetail;
      INDUSTRY_DASHBOARD.GROCERY     = cfg.industryRetail;
      INDUSTRY_DASHBOARD.SUPERMARKET = cfg.industryRetail;
    }
    if(cfg.industryDefault) INDUSTRY_DASHBOARD.DEFAULT = cfg.industryDefault;
    if(cfg.roleAdmin)   ROLE_DASHBOARD.ADMIN   = cfg.roleAdmin;
    if(cfg.roleManager){
      ROLE_DASHBOARD.MANAGER    = cfg.roleManager;
      ROLE_DASHBOARD.HR         = cfg.roleManager;
      ROLE_DASHBOARD.SUPERVISOR = cfg.roleManager;
    }
    if(cfg.showSelector === 'false') localStorage.setItem('erp_skip_selector','true');
    else if(cfg.showSelector === 'true') localStorage.setItem('erp_skip_selector','false');
  }catch(e){ console.warn('[ERP] control config override failed', e); }
})();

function _erpLoginPage(){
  const path = window.location.pathname.replace(/\/+$/,'');
  const parts = path.split('/').filter(Boolean);
  // Find how many levels deep we are from the root (Webside_Live/)
  // Root pages: login.html, index.html → return 'login.html'
  // Dashboard/ pages → return '../login.html'
  // Dashboard/sub/ pages → return '../../login.html'
  const knownRoots = ['Dashboard','Balaji_staff','demo','layouts','Components'];
  let depth = 0;
  for(let i = parts.length - 1; i >= 0; i--){
    if(knownRoots.includes(parts[i])){ depth = parts.length - i; break; }
    depth++;
  }
  if(depth <= 1) return 'login.html';
  return '../'.repeat(depth - 1) + 'login.html';
}

/* ── CRITICAL FIX: _normalise() ─────────────────────────────────
   Live GS (code_gs_live_file) wraps every response as:
     { data: { status:'success', sessionToken:'...', user:{ role, name, email, ... } } }

   Old/FINAL login.gs returns flat:
     { ok:true, status:'success', ROLE:'...', FULL_NAME:'...', ... }

   This function handles BOTH shapes and always returns a flat
   object with uppercase keys that erp-config and login.html expect.
─────────────────────────────────────────────────────────────── */
function _normalise(raw) {
  if (!raw) return { status: 'error', message: 'Empty response from server' };

  // Unwrap { data: {...} } — live GS shape
  const flat = raw.data ? raw.data : raw;

  // Now flat might be: { status:'success', sessionToken, user:{ role, name, ... } }
  // OR the old shape:  { ok:true, status:'success', ROLE, FULL_NAME, ... }

  const u = flat.user || {};

  // Resolve ROLE from all possible locations
  // FIX (same bug already found in login.html's routeAfterLogin — see its
  // comment): a multi-word role like "Assistant Chef" only had .toUpperCase()
  // applied, becoming the key "ASSISTANT CHEF" with a literal space, which
  // can never match a JS object key like ROLE_DASHBOARD.ASSISTANT_CHEF.
  // Collapsing any run of spaces/hyphens to a single underscore makes
  // "Assistant Chef", "assistant-chef", and "ASSISTANT_CHEF" all resolve
  // to the same stored ERP_ROLE.
  const role = (
    flat.ROLE      ||
    flat.role      ||
    u.ROLE         ||
    u.role         ||
    ''
  ).toString().toUpperCase().trim().replace(/[\s-]+/g,'_');

  // Resolve FULL_NAME
  const fullName = (
    flat.FULL_NAME  ||
    flat.full_name  ||
    u.FULL_NAME     ||
    u.full_name     ||
    u.name          ||
    ''
  ).toString().trim();

  // Resolve EMAIL
  const email = (
    flat.EMAIL  ||
    flat.email  ||
    u.EMAIL     ||
    u.email     ||
    ''
  ).toString().trim();

  // Resolve USER_CODE
  const userCode = (
    flat.USER_CODE  ||
    flat.user_code  ||
    u.USER_CODE     ||
    u.user_code     ||
    u.userCode      ||
    ''
  ).toString().trim();

  // Resolve CLIENT_ID
  const clientId = (
    flat.CLIENT_ID  ||
    flat.client_id  ||
    u.CLIENT_ID     ||
    u.client_id     ||
    u.clientId      ||
    ''
  ).toString().trim();

  // Resolve BRANCH
  const branch = (
    flat.BRANCH  ||
    flat.branch  ||
    u.BRANCH     ||
    u.branch     ||
    ''
  ).toString().trim();

  // Resolve session token
  const sessionToken = (
    flat.sessionToken ||
    flat.SESSION_TOKEN ||
    flat.token ||
    raw.sessionToken  ||
    ''
  ).toString().trim();

  // Resolve status — accept ok:true as success
  const status = (flat.status === 'success' || flat.ok === true || raw.ok === true || flat.success === true || raw.success === true)
    ? 'success' : (flat.status || 'error');

  return Object.assign({}, flat, {
    // Normalised status
    status,
    ok: status === 'success',
    message:      flat.message || '',
    sessionToken: sessionToken,

    // Uppercase keys (what login.html & dashboard pages read)
    ROLE:      role,
    FULL_NAME: fullName,
    EMAIL:     email,
    USER_CODE: userCode,
    CLIENT_ID: clientId,
    BRANCH:    branch,

    // Lowercase aliases (backwards compat)
    role:      role,
    full_name: fullName,
    email:     email,
    user_code: userCode,
    client_id: clientId,
    branch:    branch,
  });
}

const ERP = {

  saveSession(data){
    try{sessionStorage.removeItem("BNX_SQL_TAB_SESSION_V3");}catch(e){}
    if(window.BNX818) window.BNX818.logout();
    // data here is already _normalise()'d by erpApiRequest
    // but we run it again just in case called directly
    const n = _normalise(data);

    if(n.status !== 'success' || !n.sessionToken) throw new Error('Login did not return a valid session token');
    Object.values(ERP_KEYS).forEach(k => sessionStorage.removeItem(k));
    try{localStorage.removeItem('ERP_SESSION_DEAD');}catch(e){}
    localStorage.setItem('erp_last_active', String(Date.now()));
    localStorage.setItem(ERP_KEYS.USER,    JSON.stringify(n));
    localStorage.setItem(ERP_KEYS.SESSION, n.sessionToken || '');
    localStorage.setItem(ERP_KEYS.ROLE,    n.ROLE);
    localStorage.setItem(ERP_KEYS.CLIENT,  n.CLIENT_ID);
    /* Server expiry remains authoritative; local expiry is a fallback, not a renewal. */
    const serverExpiry = typeof n.expiresAt === 'number' ? n.expiresAt : Date.parse(n.expiresAt || '');
    localStorage.setItem(ERP_KEYS.EXPIRY, String(Math.min(Date.now()+86400000, Number.isFinite(serverExpiry) ? serverExpiry : Date.now()+86400000)));
  },

  getUser(){
    try{
      const expiry = parseInt(localStorage.getItem(ERP_KEYS.EXPIRY) || '0');
      /* Respect the stored expiry for every role. */
      if(expiry && Date.now() > expiry){
        this._clearStorage();
        return null;
      }
      const u = localStorage.getItem(ERP_KEYS.USER);
      return u ? JSON.parse(u) : null;
    }catch(e){ return null; }
  },

  getRole()    { return _erpNormRole(localStorage.getItem(ERP_KEYS.ROLE)); },
  /* true when this role must not open that dashboard page (e.g. 'reports' for social-media roles) */
  isPageHidden(page){ var h=ROLE_HIDDEN_PAGES[this.getRole()]; return !!(h && h.indexOf(String(page||''))>=0); },
  getSession() { return localStorage.getItem(ERP_KEYS.SESSION) || ''; },
  getClient()  { return localStorage.getItem(ERP_KEYS.CLIENT)  || ''; },

  _clearStorage(){
    try{sessionStorage.removeItem("BNX_SQL_TAB_SESSION_V3");}catch(e){}
    if(window.BNX818) window.BNX818.logout();
    Object.values(ERP_KEYS).forEach(k => { localStorage.removeItem(k); sessionStorage.removeItem(k); });
    try{localStorage.removeItem('ERP_SESSION_DEAD');}catch(e){}
    /* also clear alternate session keys from other ERP versions */
    ['erp_session_v1','erp_session_v2','erp_activity_log','erp_clients_cache'].forEach(function(k){
      try{ localStorage.removeItem(k); }catch(e){}
    });
  },

  logout(redirectTo){
    // Optionally tell server to clear session token
    const session = this.getSession();
    if(session){
      try{
        erpApiRequest({ action:'LOGOUT', sessionToken: session }).catch(()=>{});
      }catch(e){}
    }
    this._clearStorage();
    const dest = redirectTo || _erpLoginPage();
    _safeNavigate(dest);
  },

  /* Returns industry key (RESTAURANT/RETAIL/DEFAULT) for the logged-in user */
  getIndustryKey(){
    const user = this.getUser() || {};
    const norm = (user.INDUSTRY || user.industry || '').toString().toLowerCase().replace(/\s+/g,'');
    return INDUSTRY_ALIAS[norm] || 'DEFAULT';
  },

  /* Full resolved target URL for this user (role + industry aware) */
  getTargetDashboard(){
    const role = this.getRole();
    const user = this.getUser() || {};
    const industryDash = _erpResolveIndustryDashboard(role, user.INDUSTRY || user.industry);
    return industryDash || ROLE_DASHBOARD[role] || ROLE_DASHBOARD.DEFAULT;
  },

  goToDashboard(){
    const target = this.getTargetDashboard();
    // Always persist so welcome.html can read it without re-computing
    try{ localStorage.setItem('erp_target_dashboard', target); }catch(e){}
    const skip = localStorage.getItem('erp_skip_selector') === 'true';
    if (skip || DIRECT_OPEN_ROLES.includes(this.getRole())) { _safeNavigate(target); return; }
    // Show welcome screen first — guard against redirect loops
    var _cur = window.location.pathname.toLowerCase();
    if (!_cur.includes('welcome')) { _safeNavigate('welcome.html'); }
  },

  requireLogin(allowedRoles){
    if(window.location.protocol==='file:') return {};
    const user = this.getUser();
    if(!user){
      _safeNavigate(_erpLoginPage());
      return null;
    }
    if (_erpLockedRoleRedirect(_erpNormRole(user.ROLE || user.role))) return null;
    if(Array.isArray(allowedRoles) && allowedRoles.length > 0){
      const role = (user.ROLE || user.role || '').toString().toUpperCase();
      if(!allowedRoles.includes(role)){
        alert('⛔ Access Denied: role "' + role + '" cannot view this page.');
        _safeNavigate(_erpLoginPage());
        return null;
      }
    }
    return user;
  },

  /* Call this at the top of an industry-specific dashboard page
     (e.g. Dashboard/retail/Dashboard.html) to block users whose
     account industry/role doesn't match. Usage:
       ERP.enforceIndustryAccess('RETAIL');
  */
  enforceIndustryAccess(expectedKey){
    const user = this.getUser();
    if(!user) return this.requireLogin();
    const role = (user.ROLE||user.role||'').toUpperCase();
    if (_erpLockedRoleRedirect(_erpNormRole(role))) return null;
    if (FIXED_ROLE_DASHBOARDS.includes(role)) return user; // role-based pages skip this check
    const norm = (user.INDUSTRY||user.industry||'').toString().toLowerCase().replace(/\s+/g,'');
    const key  = INDUSTRY_ALIAS[norm] || 'DEFAULT';
    if (key !== expectedKey) {
      alert('⛔ Access Denied: this dashboard is not for your industry.');
      const target = INDUSTRY_DASHBOARD[key] || INDUSTRY_DASHBOARD.DEFAULT;
      _safeNavigate(target.indexOf('/')===0?target:target);
      return null;
    }
    return user;
  },

  injectUserInfo(){
    const user = this.getUser();
    if(!user) return;
    document.querySelectorAll('[data-erp-field]').forEach(el => {
      const field = el.getAttribute('data-erp-field');
      el.textContent = user[field] || user[field.toLowerCase()] || '';
    });
  },
};

let _ERP_API_URL = ERP_API_ENDPOINTS.V2_AUTH;

/* ── FIX ("data doesn't sync between devices" — inventory.html): every
   page in this suite (purchase-module.html, bar_module.html, kitchen-
   indent.html, chef-dashboard.html) already talks to the SAME real Apps
   Script backend for inventory data sync (SYNC_PULL_ALL/SYNC_PUSH_TABLE/
   SAVE_*), but each of those files hardcodes the URL locally — only
   inventory.html was written to read it from a SHARED global instead
   (window.BNX_API_URL / window.ERP_API_URL / window.INV_GAS_CORE, see
   inventory.html's SCRIPT_URL line), and NOTHING ever set any of those
   three globals — not here, not anywhere. So on inventory.html,
   SCRIPT_URL silently resolved to '' forever, fetch('') hit the current
   page instead of a real server, JSON parsing failed, and every push/
   pull was swallowed by erpApi()'s catch block — inventory data has been
   local-only, per-device, the entire time, even though the sync code
   itself (DB.save/pullAllFromBackend/live polling) was written correctly.
   Setting the real shared URL here — the ONE file every page already
   loads first — makes inventory.html's existing fallback chain resolve
   it automatically, with no per-page hardcoding needed. Same deployment
   purchase-module.html already uses successfully (PURCHASE_GAS_URL). */
window.INV_GAS_CORE = 'https://script.google.com/macros/s/AKfycbz39r1zo4LGqHJXpwDsQFulHdp3qsjiLRxRiSIEBBObI_3310_n2izF_gAjofaIHgSJ/exec';

const IS_LOCAL_FILE = (typeof location !== 'undefined' && location.protocol === 'file:');
if (IS_LOCAL_FILE) { console.log('[ERP] Local file mode - GAS calls disabled'); }

function erpLoadRegistry(cb){
  // Use direct fallback URL — avoids JSONP errors on Netlify
  console.log('[ERP] Auth endpoint:', _ERP_API_URL, 'Core endpoint:', ERP_API_ENDPOINTS.V2_CORE);
  if(cb) cb(_ERP_API_URL);
}

/* ── CORE API REQUEST (v4.1) ─────────────────────────────────────
   - PING uses GET (avoids CORS preflight)
   - All other actions use POST with text/plain (avoids preflight)
   - _normalise() called on every response so callers always get
     a flat object with uppercase keys regardless of GS version
─────────────────────────────────────────────────────────────── */

/* ── DEMO MODE: works without GAS URL ── */
const _DEMO_USERS = [
  {id:'admin',    pw:'admin',    ROLE:'SUPER_ADMIN',FULL_NAME:'Super Admin',  BRANCH:'Main Branch', CLIENT:'Balaji NextGen'},
  {id:'manager',  pw:'manager',  ROLE:'MANAGER',    FULL_NAME:'Manager',      BRANCH:'Main Branch', CLIENT:'Balaji NextGen'},
  {id:'cashier',  pw:'cashier',  ROLE:'CASHIER',    FULL_NAME:'Cashier',      BRANCH:'Counter 1',   CLIENT:'Balaji NextGen'},
  {id:'chef',     pw:'chef',     ROLE:'CHEF',       FULL_NAME:'Chef',         BRANCH:'Kitchen',     CLIENT:'Balaji NextGen'},
  {id:'asstchef', pw:'asstchef', ROLE:'ASSISTANT_CHEF',FULL_NAME:'Assistant Chef',BRANCH:'Kitchen', CLIENT:'Balaji NextGen'},
  {id:'waiter',   pw:'waiter',   ROLE:'WAITER',     FULL_NAME:'Waiter',       BRANCH:'Floor 1',     CLIENT:'Balaji NextGen'},
  {id:'owner',    pw:'owner',    ROLE:'OWNER',      FULL_NAME:'Owner',        BRANCH:'HQ',          CLIENT:'Balaji NextGen'},
  {id:'developer',pw:'dev123',   ROLE:'DEVELOPER',  FULL_NAME:'Developer',    BRANCH:'Tech',        CLIENT:'Balaji NextGen'},
  {id:'admin@demo.com',pw:'demo123',ROLE:'SUPER_ADMIN',FULL_NAME:'Demo Admin',BRANCH:'Main',        CLIENT:'Balaji NextGen'},
];

function _erpDemoLogin(loginId, password) {
  const id  = (loginId  || '').toLowerCase().trim();
  const pwd = (password || '').trim();
  for (const u of _DEMO_USERS) {
    if (u.id.toLowerCase() === id && u.pw === pwd) {
      return { status:'success', ROLE:u.ROLE, FULL_NAME:u.FULL_NAME, BRANCH:u.BRANCH, CLIENT:u.CLIENT, EMAIL:id };
    }
  }
  return { status:'error', message:'Invalid credentials.\n\nDemo: admin/admin · cashier/cashier · chef/chef · manager/manager' };
}

async function erpApiRequest(payload, endpoint){
  let raw;
  const ep = endpoint || (/^(LOGIN|LOGOUT|AUTH_LOGIN|VERIFY_LOGIN|VERIFY_SESSION|OTP_LOGIN|SEND_OTP|VERIFY_OTP|RESET_PASSWORD)$/.test(String(payload&&payload.action||''))?'V2_AUTH':'V2_CORE');
  const pageEndpoints=typeof GAS_APIS_DASH!=='undefined'?GAS_APIS_DASH:null;
  const target=(pageEndpoints&&pageEndpoints[ep])||ERP_API_ENDPOINTS[ep]||_ERP_API_URL;

  if(payload && payload.action === 'PING'){
    const r = await fetch(target + '?action=PING', { method:'GET', redirect:'follow' });
    const t = await r.text();
    raw = JSON.parse(t);
    return raw;
  }

  const resp = await fetch(target, {
    method  : 'POST',
    headers : { 'Content-Type': 'text/plain' },
    body    : JSON.stringify(payload),
    redirect: 'follow',
  });
  const text = await resp.text();
  if(!resp.ok) {
    const e=new Error('ERP API HTTP '+resp.status+' at '+target);
    e.status=resp.status; e.responseText=text.slice(0,300); throw e;
  }
  raw = JSON.parse(text);
  // Login normalization must not discard menu arrays or envelope status.
  if(payload && /^(LOGIN|AUTH_LOGIN|VERIFY_LOGIN|VERIFY_OTP)$/.test(String(payload.action||'')))return _normalise(raw);
  return Object.assign({},_normalise(raw),raw);
}

function erpReadSheet(sheetId, sheetName, tq, cb){
  const url    = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}&tq=${encodeURIComponent(tq||'SELECT *')}`;
  const cbName = '__gvizCb_' + Math.random().toString(36).slice(2);
  const s      = document.createElement('script');
  window[cbName] = function(data){
    if(document.head.contains(s)) document.head.removeChild(s);
    delete window[cbName];
    const cols = data.table.cols.map(c => c.label || c.id);
    const rows = data.table.rows.map(row =>
      Object.fromEntries(cols.map((col, i) => [col, row.c[i]?.v ?? '']))
    );
    cb(rows);
  };
  s.src     = url + `&callback=${cbName}&responseHandler=${cbName}`;
  s.onerror = () => {
    if(document.head.contains(s)) document.head.removeChild(s);
    delete window[cbName];
    cb([]);
  };
  document.head.appendChild(s);
}

function erpRenderTopbar(containerId){
  const user = ERP.getUser();
  if(!user) return;
  const el = document.getElementById(containerId);
  if(!el) return;
  el.innerHTML = `
    <span style="font-size:13px;font-weight:600;">${user.FULL_NAME||user.full_name||'User'}</span>
    <span style="font-size:11px;opacity:.7;margin-left:4px;">[${user.ROLE||user.role||''}]</span>
    <button onclick="ERP.logout()" style="margin-left:14px;padding:7px 14px;background:#EF4444;color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer;">🚪 Logout</button>
  `;
}

erpLoadRegistry();


// ── SAFE NAVIGATION — suppresses "Unsafe attempt to load URL" on file:// ──
function _safeNavigate(url) {
  if (!url) return;
  try {
    window.location.href = url;
  } catch(e) {
    try { window.location.assign(url); } catch(e2) {}
  }
}

// ── API ENDPOINT ALIASES (required by dashboard pages) ─────────
async function erpFrontendApi(payload) { return erpApiRequest(payload, 'V2_FRONTEND'); }
async function erpCoreApi(payload)     { return erpApiRequest(payload, 'V2_CORE'); }
async function erpAuthApi(payload)     { return erpApiRequest(payload, 'V2_AUTH'); }


/* ═══════════════════════════════════════════════════════════════
   AUTO LOGOUT ON INACTIVITY — 15 minutes
   Tracks: mousemove, keydown, click, scroll, touchstart
   Shows: 60-second countdown warning before logout
   Works on: every page that loads erp-config.js
═══════════════════════════════════════════════════════════════ */
// BNX731: no inactivity logout. Server expiry and manual logout remain authoritative.

// BNX818: explicit staging reads; existing ERP routing remains unchanged.
window.BNX_CLOUD_CONFIG=Object.freeze({mode:"STAGING",writesEnabled:false,historyOnly:true});
ERP.cloudHistory=function(from,to,limit=100,offset=0,location="LOC00001"){
  if(!ERP.getUser() || !ERP.getClient()) throw Error("ERP login required");
  if(!window.BNX818) throw Error("Load BNX_NEXTGEN_API/bnx-api.js first");
  return window.BNX818.history(ERP.getClient(),location,from,to,limit,offset);
};
window.addEventListener("storage",function(e){if(e.key===null || Object.values(ERP_KEYS).includes(e.key)){if(window.BNX818)window.BNX818.logout();}});

// BNX825: explicit authenticated SQL reads; legacy production writes unchanged.
ERP.connectCloud=async function(email,password){if(!ERP.getUser()||!ERP.getClient()||!ERP.getSession())throw Error('ERP login required');return window.BNX825.login(email,password,ERP.getClient());};
ERP.cloudStatus=function(){return {production:'GOOGLE_SHEETS',target:'SUPABASE',authenticated:!!window.BNX825?.connected(),writesEnabled:false};};
