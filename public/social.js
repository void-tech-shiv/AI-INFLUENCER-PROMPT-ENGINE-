export const moods=['Editorial','Playful','Minimal','Hinglish'];
const captions={
Editorial:['A study in quiet confidence.','Style is in the details.','A little elegance, entirely on my own terms.','An editorial moment, away from the noise.'],
Playful:['Caught between a candid and a fashion moment.','Outfit decided, plans optional.','Today’s mood: make it a moment.','A little main-character energy.'],
Minimal:['Less noise, more intention.','Simply a moment.','In my element.','Quietly confident.'],
Hinglish:['Thoda style, thoda apna vibe.','Aaj ka mood: khud ke liye ready.','Bas ek achha outfit aur achhi vibes.','Apni vibe, apne rules.']
};
export function socialCopy(scene,mode='Feed',mood='Editorial',random=Math.random,history=[]){
const pool=captions[mood]||captions.Editorial;const unused=pool.filter(x=>!history.slice(-4).some(h=>h.caption===x));const options=unused.length?unused:pool;
const caption=options[Math.floor(random()*options.length)];
const outfit=scene.outfit.toLowerCase();
const niche=/bikini|swimsuit|beach/.test(outfit)?'#BeachStyle':/saree|lehenga|choli|brocade/.test(outfit)?'#IndianFashion':/dress|gown/.test(outfit)?'#DressStyle':'#OutfitInspiration';
return {caption,hashtags:['#AIInfluencer','#VirtualCreator',niche,mode==='Reel'?'#FashionReels':'#FashionPhotography','#DigitalFashion'].join(' '),altText:'AI-generated fashion image concept: '+scene.outfit+'; '+scene.pose+'; '+scene.location+'.',storyText:mode==='Story'?caption:'',disclosure:'AI-generated fictional influencer content'};
}
export function trendBrief(value=''){return String(value).trim().slice(0,600);}
