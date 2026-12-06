import {socialCopy,trendBrief,moods} from './social.js';
export {moods};
import {adapt} from './adapters.js';
import {extraOutfits,extraPoses,extraLocations,lighting,lenses,hair} from './catalog.js';
export {lighting,lenses,hair};
export const platforms=['Universal','ChatGPT','Gemini','Midjourney','FLUX','Stable Diffusion','ComfyUI','Leonardo','Grok'];
export const outfits=['Black satin cowl-neck mini dress','Ivory linen co-ord','Emerald silk saree','Burgundy asymmetric bodycon dress','Floral bikini with sarong','Denim skirt and corset top','Champagne halter maxi','Leather jacket and pleated skirt','Tailored jumpsuit','Embroidered lehenga',...extraOutfits];
export const poses=['Seated sideways, relaxed shoulders','Walking mid-stride','Looking over shoulder','Adjusting sunglasses','Natural three-quarter profile','Leaning on railing','Turning mid-motion','Standing with hands relaxed','Seated cross-legged','Looking out a window',...extraPoses];
export const locations=['Minimalist studio','Rooftop terrace','Outdoor cafe','Goa beach','City street','Resort poolside','Courtyard','Botanical garden',...extraLocations];
export const expressions=['Subtle confident smirk','Natural laughter','Neutral expression','Thoughtful gaze','Teeth-visible smile'];
export const formats=['4:5','9:16','1:1'];
export const canonical=value=>String(value??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
export function generate(input={},history=[],random=Math.random){
const {name='Aira Mehra',identity='Fictional adult Indian woman, age 19, natural slightly curvy body',platform='Universal',ratio='4:5',mode='Feed',mood='Editorial',trend='',framing='Full-body editorial',angle='Eye-level',accessories='Minimal jewelry'}=input;
if(typeof name!=='string'||!name.trim()||name.length>200||typeof identity!=='string'||!identity.trim()||identity.length>10000)throw Error('Invalid influencer identity');
if(!platforms.includes(platform)||!formats.includes(ratio)||!['Feed','Story','Reel'].includes(mode))throw Error('Invalid platform or format');
const choose=(key,items)=>{if(input[key]&&input[key]!=='Random'){if(history.some(h=>canonical(h[key])===canonical(input[key])))throw Error('Already used: '+key);if(typeof input[key]!=='string'||input[key].length>500)throw Error('Invalid '+key);return input[key].trim();}const used=new Set(history.map(h=>canonical(h[key])));const available=items.filter(v=>!used.has(canonical(v)));if(!available.length)throw Error('Library exhausted: '+key);return available[Math.floor(random()*available.length)];};
const recent=history.at(-1)||{};
const rotate=(key,items)=>{if(input[key]&&input[key]!=='Random')return input[key];const pool=items.filter(x=>x!==recent[key]);return pool[Math.floor(random()*pool.length)]};
const result={framing,angle,accessories,outfit:choose('outfit',outfits),pose:choose('pose',poses),location:choose('location',locations),expression:rotate('expression',expressions),lighting:rotate('lighting',lighting),lens:rotate('lens',lenses),hair:rotate('hair',hair)};
const negative='Distorted anatomy, extra fingers, fused hands, plastic skin, identity drift, unnatural fabric, text, watermarks';
const brief=trendBrief(trend);
const scene='Professional photorealistic fashion photograph of '+name+'. '+identity+'. If a reference is supplied, preserve facial identity, skin tone and body proportions. Outfit: '+result.outfit+'. Pose: '+result.pose+'. Location: '+result.location+'. Expression: '+result.expression+'. Lighting: '+result.lighting+'. Camera: '+result.lens+'. Hairstyle: '+result.hair+'. Framing: '+framing+'. Camera angle: '+angle+'. Accessories: '+accessories+'. Natural skin texture, realistic anatomy, believable lighting, natural fabric physics, editorial composition. Avoid '+negative+'. Output aspect ratio '+ratio+', highest available resolution, target '+({'4:5':'3200 × 4000 master, 1080 × 1350 feed export','9:16':'2160 × 3840 master, 1080 × 1920 story export','1:1':'4096 × 4096 master'}[ratio])+'. No stretching or borders.'+(brief?' Creative direction supplied by the user: '+brief+'. Preserve identity and selected outfit, pose and location.':'');
return {...result,platform,ratio,name,mode,...adapt(platform,scene,negative,ratio,mode),trend:brief,...socialCopy(result,mode,mood,random,history)};
}

export function planBatch(input={},history=[],count=7,random=Math.random){if(!Number.isInteger(count)||count<1||count>30)throw Error('Choose 1–30 posts');const result=[];for(let i=0;i<count;i++){const item=generate(input,[...history,...result],random);result.push(item)}return result}
