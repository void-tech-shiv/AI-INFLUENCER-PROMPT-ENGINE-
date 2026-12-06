// Research records are entered by the user; never claim automatic trend verification.
export function validateTrend(record,now=Date.now()){
const title=String(record.title||'').trim().slice(0,120),brief=String(record.brief||'').trim().slice(0,600),date=String(record.date||'');
let source;try{source=new URL(record.source)}catch{throw Error('Enter a valid source URL')}
if(source.protocol!=='https:'||source.username||source.password)throw Error('Use a public HTTPS source');
if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Enter a research date');
const time=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date||time>now)throw Error('Invalid or future research date');
if(!title||!brief)throw Error('Enter title and creative direction');
return {title,brief,date,source:source.href,ageDays:Math.floor((now-time)/86400000),verification:'User-supplied source; not independently verified'};
}
export const researchLinks={Pinterest:'https://trends.pinterest.com/',Google:'https://trends.google.com/trends/',Instagram:'https://www.instagram.com/explore/'};
