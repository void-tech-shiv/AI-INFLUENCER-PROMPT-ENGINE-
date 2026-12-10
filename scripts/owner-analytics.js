const VISIT_TIME_ZONE = 'Asia/Kolkata';
const visitDateFormat = new Intl.DateTimeFormat('en-CA', {timeZone:VISIT_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const obviousBot = /bot\b|crawler|spider|slurp|headless|lighthouse|google-inspectiontool|monitoring|curl\b|wget\b/i;
export function visitDate(now = new Date()) {
  const p = Object.fromEntries(visitDateFormat.formatToParts(now).map(({type,value})=>[type,value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function isPublicVisit(request, publicPaths = ['/', '/index.html']) {
  if (request.method !== 'GET' || !publicPaths.includes(new URL(request.url).pathname)) return false;
  const h=request.headers, ua=h.get('user-agent')||'';
  if (!ua || obviousBot.test(ua) || request.cf?.botManagement?.verifiedBot) return false;
  if (/prefetch|prerender/i.test([h.get('purpose'),h.get('sec-purpose'),h.get('x-purpose')].filter(Boolean).join(' '))) return false;
  const mode=h.get('sec-fetch-mode'), dest=h.get('sec-fetch-dest');
  if ((mode&&mode!=='navigate')||(dest&&dest!=='document')) return false;
  return (mode==='navigate'&&dest==='document') || /(?:^|,)\s*text\/html(?:[;,]|$)/i.test(h.get('accept')||'');
}
export async function recordVisit(request,db,now=new Date(),publicPaths) {
  if (!db || !isPublicVisit(request,publicPaths)) return false;
  await db.prepare('INSERT INTO daily_visits (day, visits) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET visits = visits + 1').bind(visitDate(now)).run();
  return true;
}
export async function dailyStats(db,now=new Date()) {
  const end=visitDate(now), epoch=Date.parse(end+'T00:00:00Z');
  const days=Array.from({length:14},(_,i)=>new Date(epoch+(i-13)*86400000).toISOString().slice(0,10));
  const {results}=await db.prepare('SELECT day, visits FROM daily_visits WHERE day BETWEEN ?1 AND ?2 ORDER BY day').bind(days[0],end).all();
  const counts=new Map(results.map(({day,visits})=>[day,visits]));
  return {timezone:VISIT_TIME_ZONE,metric:'page_visits',days:days.map(date=>({date,visits:counts.get(date)??0}))};
}
