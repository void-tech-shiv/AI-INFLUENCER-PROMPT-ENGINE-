export const platforms=['Universal','ChatGPT','Gemini','Midjourney','FLUX','Stable Diffusion','ComfyUI','Leonardo','Grok'];
export const outfits=['Black satin cowl-neck mini dress','Ivory linen co-ord','Emerald silk saree','Burgundy asymmetric bodycon dress','Floral bikini with sarong','Denim skirt and corset top','Champagne halter maxi','Leather jacket and pleated skirt','Tailored jumpsuit','Embroidered lehenga'];
export const poses=['Seated sideways, relaxed shoulders','Walking mid-stride','Looking over shoulder','Adjusting sunglasses','Natural three-quarter profile','Leaning on railing','Turning mid-motion','Standing with hands relaxed','Seated cross-legged','Looking out a window'];
export const locations=['Minimalist studio','Rooftop terrace','Outdoor cafe','Goa beach','City street','Resort poolside','Courtyard','Botanical garden'];
export const expressions=['Subtle confident smirk','Natural laughter','Neutral expression','Thoughtful gaze','Teeth-visible smile'];
export const formats=['4:5','9:16','1:1'];
export function generate(input={},history=[],random=Math.random){
const {name='Aira Mehra',identity='Fictional adult Indian woman, age 19, natural slightly curvy body',platform='Universal',ratio='4:5'}=input;
if(!platforms.includes(platform)||!formats.includes(ratio))throw Error('Invalid platform or format');
const choose=(key,items)=>{if(input[key]&&input[key]!=='Random')return input[key];const available=items.filter(v=>!history.some(h=>h[key]===v));if(!available.length)throw Error('Library exhausted: '+key);return available[Math.floor(random()*available.length)];};
const result={outfit:choose('outfit',outfits),pose:choose('pose',poses),location:choose('location',locations),expression:input.expression&&input.expression!=='Random'?input.expression:expressions[Math.floor(random()*expressions.length)]};
const negative='Distorted anatomy, extra fingers, plastic skin, text, watermarks';
const prompt='Professional photorealistic fashion photograph of '+name+'. '+identity+'. If a reference is supplied, preserve facial identity, skin tone and body proportions. Outfit: '+result.outfit+'. Pose: '+result.pose+'. Location: '+result.location+'. Expression: '+result.expression+'. Natural skin texture, realistic anatomy, believable lighting, natural fabric physics, editorial composition. Avoid '+negative+'. Portrait aspect ratio '+ratio+', highest available resolution.'+(platform==='Midjourney'?' --ar '+ratio:'');
return {...result,platform,ratio,name,prompt,negative:['Stable Diffusion','ComfyUI','Leonardo'].includes(platform)?negative:'',caption:'A moment, a mood, a little style.',hashtags:'#AIInfluencer #DigitalCreator #FashionEditorial #VirtualInfluencer #StyleInspiration'};
}
