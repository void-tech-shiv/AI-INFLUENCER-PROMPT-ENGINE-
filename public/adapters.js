export function adapt(platform,scene,negative,ratio,mode){
const notes={
Universal:'Use the approved reference image separately if supported.',
ChatGPT:'Create the image directly. Treat any attached identity reference as the same fictional adult character; change only the specified creative details.',
Gemini:'Generate the image using the attached character reference where available; prioritize identity preservation and natural photographic detail.',
Midjourney:'Photographic fashion editorial, realistic details, coherent styling.',
FLUX:'Natural language photographic description. Preserve reference identity using the selected workflow if available.',
'Stable Diffusion':'Positive prompt: photographic fashion portrait with coherent subject and scene.',
ComfyUI:'Positive conditioning text; supply the reference through a compatible workflow separately.',
Leonardo:'Photorealistic fashion portrait; use character reference controls where available.',
Grok:'Create a realistic editorial photograph following the supplied visual reference where supported.'
};
const motion=mode==='Reel'?'\nVideo concept: 5–8 second continuous fashion shot, subtle natural movement, stable facial identity and consistent outfit; use a video-capable model.':'';
return {prompt:notes[platform]+'\n'+scene+motion+(platform==='Midjourney'?' --ar '+ratio:''),negative:['Stable Diffusion','ComfyUI','Leonardo'].includes(platform)?negative:''};
}
