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
export const headDirections=['Front-facing','Left three-quarter','Right three-quarter','Left profile','Right profile','Chin slightly raised','Chin slightly lowered','Turned over the shoulder'];
export const gazes=['Toward the camera','Just left of the camera','Just right of the camera','Slightly upward','Slightly downward','Away from the camera'];
export const formats=['4:5','9:16','1:1'];
export const canonical=value=>String(value??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const lookFields=['outfit','pose','location'];
const lookCatalog=[outfits,poses,locations];
// Only specialize unambiguous settings; ambiguous cafés or verandas can be indoors or out.
function automaticLighting(location){
  const key=canonical(location);
  if(/\b(?:outdoor|rooftop|beach|poolside|courtyard|garden|city street|city sidewalk|riverside walkway|market lane|park path|resort terrace)\b/.test(key))
    return /\bevening\b/.test(key)?['Warm ambient practical lights','Subtle backlight','Side-lit editorial']:lighting.filter(value=>!['Soft window light','Large diffused studio softbox'].includes(value));
  if(/\b(?:studio|hotel lobby|art gallery|bookshop|museum atrium)\b/.test(key))
    return lighting.filter(value=>!['Golden hour','Overcast daylight','Open shade'].includes(value));
  return lighting;
}

// Older catalog poses have gaze appended. Separate gaze now owns that instruction.
export const physicalPose=value=>typeof value==='string'?value.replace(/, looking (?:directly at camera|left past camera|right past camera|slightly downward)$/i,''):value;
const lookValue=(field,value)=>canonical(field==='pose'?physicalPose(value):value);
export const lookKey=look=>JSON.stringify(lookFields.map(field=>lookValue(field,look[field])));
const isAuto=value=>value==null||['','random','auto'].includes(canonical(value));
function chooseLook(input,history,random){
  const pools=lookFields.map((field,i)=>{
    const value=input[field];
    if(!isAuto(value)){
      if(typeof value!=='string'||value.length>500)throw Error('Invalid '+field);
      return [value.trim()];
    }
    const unique=new Map();
    for(const entry of lookCatalog[i]){
      const key=lookValue(field,entry);
      if(!unique.has(key))unique.set(key,entry);
    }
    return [...unique.values()];
  });
  const [outfitPool,posePool,locationPool]=pools;
  const indices=pools.map((pool,i)=>new Map(pool.map((value,j)=>[lookValue(lookFields[i],value),j])));
  // Represent the Cartesian product by positions, without materializing it or retrying at random.
  const blocked=new Set();
  for(const look of history){
    const [a,b,c]=lookFields.map((field,i)=>indices[i].get(lookValue(field,look[field])));
    if(a!==undefined&&b!==undefined&&c!==undefined)blocked.add((a*posePool.length+b)*locationPool.length+c);
  }
  const total=outfitPool.length*posePool.length*locationPool.length;
  const left=total-blocked.size;
  if(!left)throw Error(total===1?'Already used: this outfit, pose and location combination':'No unused look matches these choices. Change an outfit, pose or location.');
  let slot=Math.floor(random()*left);
  for(const taken of [...blocked].sort((a,b)=>a-b)){
    if(taken>slot)break;
    slot++;
  }
  const location=locationPool[slot%locationPool.length];
  const pose=posePool[Math.floor(slot/locationPool.length)%posePool.length];
  const outfit=outfitPool[Math.floor(slot/(posePool.length*locationPool.length))];
  return {outfit,pose,location};
}
export function generate(input={},history=[],random=Math.random){
const {name,identity,platform='Universal',ratio='4:5',mode='Feed',mood='Editorial',trend='',framing='Full-body editorial',angle='Eye-level',accessories='Minimal jewelry'}=input;
if(typeof name!=='string'||!name.trim()||name.length>200||typeof identity!=='string'||!identity.trim()||identity.length>10000)throw Error('Invalid influencer identity');
if(!platforms.includes(platform)||!formats.includes(ratio)||!['Feed','Story','Reel'].includes(mode))throw Error('Invalid platform or format');
const rotate=(key,items,lookback=1)=>{
  if(!isAuto(input[key]))return input[key];
  const used=new Set(history.slice(-lookback).map(item=>canonical(item[key])));
  const pool=items.filter(item=>!used.has(canonical(item)));
  const available=pool.length?pool:items;
  return available[Math.floor(random()*available.length)];
};
const look=chooseLook(input,history,random);
const result={framing,angle,accessories,...look,expression:rotate('expression',expressions),lighting:rotate('lighting',automaticLighting(look.location)),lens:rotate('lens',lenses),hair:rotate('hair',hair),headDirection:rotate('headDirection',headDirections,3),gaze:rotate('gaze',gazes,3)};
const negative='Distorted anatomy, extra fingers, fused hands, plastic skin, identity drift, unnatural fabric, text, watermarks';
const brief=trendBrief(trend);
const scene='Professional photorealistic fashion photograph of '+name+'. '+identity+'. If a reference is supplied, use it only for facial identity, skin tone and body proportions. Do not copy clothing, accessories, pose, lighting or background from the reference; follow the creative choices below. Outfit: '+result.outfit+'. Pose: '+physicalPose(result.pose)+'. Head direction: '+result.headDirection+'. Gaze: '+result.gaze+'. Location: '+result.location+'. Expression: '+result.expression+'. Lighting: '+result.lighting+'. Camera: '+result.lens+'. Hairstyle: '+result.hair+'. Framing: '+framing+'. Camera angle: '+angle+'. Accessories: '+accessories+'. Natural skin texture, realistic anatomy, believable lighting, natural fabric physics, editorial composition. Avoid '+negative+'. Output aspect ratio '+ratio+', highest available resolution, target '+({'4:5':'3200 × 4000 master, 1080 × 1350 feed export','9:16':'2160 × 3840 master, 1080 × 1920 story export','1:1':'4096 × 4096 master'}[ratio])+'. No stretching or borders.'+(brief?' Creative direction supplied by the user: '+brief+'. Preserve identity and selected outfit, pose and location.':'');
return {...result,platform,ratio,name,mode,...adapt(platform,scene,negative,ratio,mode),trend:brief,...socialCopy({...result,pose:physicalPose(result.pose)},mode,mood,random,history)};
}

export function planBatch(input={},history=[],count=7,random=Math.random){if(!Number.isInteger(count)||count<1||count>30)throw Error('Choose 1–30 posts');const result=[];for(let i=0;i<count;i++){const item=generate(input,[...history,...result],random);result.push(item)}return result}
