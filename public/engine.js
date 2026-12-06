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
export function generate(input={},history=[],random=Math.random){
const {name='Aira Mehra',identity='Fictional adult Indian woman, age 19, natural slightly curvy body',platform='Universal',ratio='4:5',mode='Feed',mood='Editorial',trend='',framing='Full-body editorial',angle='Eye-level',accessories='Minimal jewelry'}=input;
if(!platforms.includes(platform)||!formats.includes(ratio)||!['Feed','Story','Reel'].includes(mode))throw Error('Invalid platform or format');
const choose=(key,items)=>{if(input[key]&&input[key]!=='Random'){if(history.some(h=>h[key]===input[key]))throw Error('Already used: '+key);return input[key];}const used=new Set(history.map(h=>h[key]));const available=items.filter(v=>!used.has(v));if(!available.length)throw Error('Library exhausted: '+key);return available[Math.floor(random()*available.length)];};
const result={framing,angle,accessories,outfit:choose('outfit',outfits),pose:choose('pose',poses),location:choose('location',locations),expression:input.expression&&input.expression!=='Random'?input.expression:expressions.filter(x=>x!==history.at(-1)?.expression)[Math.floor(random()*expressions.filter(x=>x!==history.at(-1)?.expression).length)],lighting:input.lighting&&input.lighting!=='Random'?input.lighting:lighting[Math.floor(random()*lighting.length)],lens:input.lens&&input.lens!=='Random'?input.lens:lenses[Math.floor(random()*lenses.length)],hair:input.hair&&input.hair!=='Random'?input.hair:hair[Math.floor(random()*hair.length)]};
const negative='Distorted anatomy, extra fingers, plastic skin, text, watermarks';
const brief=trendBrief(trend);
const scene='Professional photorealistic fashion photograph of '+name+'. '+identity+'. If a reference is supplied, preserve facial identity, skin tone and body proportions. Outfit: '+result.outfit+'. Pose: '+result.pose+'. Location: '+result.location+'. Expression: '+result.expression+'. Lighting: '+result.lighting+'. Camera: '+result.lens+'. Hairstyle: '+result.hair+'. Framing: '+framing+'. Camera angle: '+angle+'. Accessories: '+accessories+'. Natural skin texture, realistic anatomy, believable lighting, natural fabric physics, editorial composition. Avoid '+negative+'. Portrait aspect ratio '+ratio+', highest available resolution.'+(brief?' Creative direction supplied by the user: '+brief+'. Preserve identity and selected outfit, pose and location.':'');
return {...result,platform,ratio,name,mode,...adapt(platform,scene,negative,ratio,mode),trend:brief,...socialCopy(result,mode,mood,random,history)};
}
