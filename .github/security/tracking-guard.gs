// Reviewed replacement for Apps Script track_(d); deploy via the office owner.
// Requires existing officeChallenge_, officeUseChallenge_, rows_, num_, day_ helpers.
// Phase 1: OFFICE_TRACK_REQUIRE_CHALLENGE absent/false, legacy clients still work.
// Phase 2 (after new client is verified and old caches expire): set property to true.
function track_(d) {
  var ref = String(d.ref || '').trim(), phone = num_(d.phone);
  if (!/^\d{4}-\d{4,15}$/.test(ref) || !/^\d{9,15}$/.test(phone)) return {ok:false,error:'invalid'};
  var required = PropertiesService.getScriptProperties().getProperty('OFFICE_TRACK_REQUIRE_CHALLENGE') === 'true';
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(2000)) return {ok:false,error:'busy'};
  try {
    var cache = CacheService.getScriptCache();
    var hash = function (s) {
      return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s)
        .map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join('');
    };
    var now = Date.now(), hour = Math.floor(now/3600000), minute = Math.floor(now/60000);
    var rules = [
      ['track_ref_'+hash(ref)+':'+hour,10,3600],
      ['track_phone_'+hash(phone)+':'+hour,20,3600],
      ['track_global:'+minute,120,60]
    ];
    var counts = rules.map(function(r){return Number(cache.get(r[0]) || 0);});
    if (rules.some(function(r,i){return !Number.isFinite(counts[i]) || counts[i]>=r[1];})) return {ok:false,error:'limit'};
    rules.forEach(function(r,i){cache.put(r[0],String(counts[i]+1),r[2]);});
  } finally {lock.releaseLock();}
  // New clients must always present a valid token; legacy clients are permitted
  // only during the explicit backwards-compatible rollout.
  if (required || Object.prototype.hasOwnProperty.call(d,'turnstile_token')) {
    var digest=officeChallenge_(d,'complaint_track');
    if (!digest) return {ok:false,error:'challenge'};
    if (!lock.tryLock(2000)) return {ok:false,error:'busy'};
    try {if (!officeUseChallenge_(digest)) return {ok:false,error:'challenge'};}
    finally {lock.releaseLock();}
  }
  var found=rows_().filter(function(r){return String(r._ref)===ref&&(num_(r.reporter_phone)===phone||num_(r.whatsapp)===phone);})[0];
  if (!found) return {ok:false,error:'notfound'};
  return {ok:true,ref:ref,status:String(found._status),sector:String(found.sector),area:String(found.area),time:String(found._time).slice(0,10),
    updated:String(found._updated).slice(0,10),sent:String(found._sent),due:day_(found._due),reply:String(found._public)};
}
