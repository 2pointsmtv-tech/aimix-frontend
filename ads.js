/* Meta ads, for index.html and master.html: carries the ad click to the sale.
   Loaded with defer and called only behind "if it exists" checks. Nothing here may ever stop a page
   or a purchase: every step fails quietly. The 2pointssound.com twin is tools/meta.js in aimix-studio.
   adClick()   at the buy button: saves the ad click under the account id. The Stripe link keeps the
               plain account id as its reference, because that's what unlocks the plan.
   after paying (?paid=true): that address doesn't say which order it was, so ask the server, then send
               Meta the Purchase with the SAME event id the server used. One sale, counted once.
               No answer = send nothing; the server has already reported the sale. */
(function(){
var API='https://aimix-backend-production.up.railway.app',TAGS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
function cookie(n){try{var m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):'';}catch(e){return '';}}
function keep(n,v){try{document.cookie=n+'='+encodeURIComponent(v)+';path=/;max-age=7776000;SameSite=Lax'+(location.protocol==='https:'?';Secure':'');}catch(e){}}
function id(){var a=new Uint8Array(8),s='';crypto.getRandomValues(a);a.forEach(function(b){s+=('0'+b.toString(16)).slice(-2);});return s;}
function utm(){try{var o=JSON.parse(cookie('ad_utm')||'{}'),r={};TAGS.forEach(function(k){if(typeof o[k]==='string'&&o[k])r[k]=o[k];});return r;}catch(e){return {};}}
try{
  var q=new URLSearchParams(location.search),u={},c=q.get('fbclid');
  TAGS.forEach(function(k){var v=(q.get(k)||'').slice(0,100);if(v)u[k]=v;});
  if(u.utm_source||u.utm_campaign)keep('ad_utm',JSON.stringify(u));
  /* the pixel normally keeps the click in _fbc; this covers it loading late */
  if(c&&/^[\w.-]{5,400}$/.test(c)&&cookie('ad_fbc').split('.').slice(3).join('.')!==c)keep('ad_fbc','fb.1.'+Date.now()+'.'+c);
}catch(e){}
window.adClick=function(){
  try{
    var uid=JSON.parse(localStorage.getItem('aimix_user')||'{}').id,i=id();
    if(!/^[0-9a-f-]{36}$/i.test(uid||''))return;
    if(navigator.sendBeacon(API+'/ad-click',JSON.stringify({id:i,account:uid,fbc:cookie('_fbc')||cookie('ad_fbc'),fbp:cookie('_fbp'),page_url:location.origin+location.pathname,utm:utm()})))
      localStorage.setItem('ad_sale',JSON.stringify({id:i,t:Date.now()}));
  }catch(e){}
};
try{
  var w=JSON.parse(localStorage.getItem('ad_sale')||'null'),n=0;
  if(w&&!(Date.now()-w.t<7*864e5)){localStorage.removeItem('ad_sale');w=null;}
  if(w&&window._justPaid)(function ask(){
    fetch(API+'/ad-sale?id='+encodeURIComponent(w.id)).then(function(r){return r.ok?r.json():{};}).catch(function(){return {};}).then(function(s){
      if(s&&s.event_id){
        localStorage.removeItem('ad_sale');
        window.fbq&&fbq('track','Purchase',Object.assign({content_name:s.name,content_category:s.category,value:s.value,currency:'USD'},utm()),{eventID:s.event_id});
      }else if(++n<15)setTimeout(ask,2000);
    }).catch(function(){});
  })();
}catch(e){}
})();
