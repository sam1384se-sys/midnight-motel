// node build.mjs  ->  game/index.html  (one self-contained file; nothing is fetched at run time)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), src = path.join(root, 'src'), js = fs.readdirSync(src).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(src, f), 'utf8').trim()).join('\n').replace(/^ +/gm, '').replace(/^(\/\/.*|\/\*(?:(?!\*\/).)*\*\/)\n/gm, ''); /* comment lines stay in src/ */
/* pictures for the channel frames: any jpg / png / webp in posters/, in name order (keep them small: 640x360) */
const pd = path.join(root, 'posters'), posters = fs.existsSync(pd) ? fs.readdirSync(pd).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort().slice(0, 6).map(f => `data:image/${/png$/i.test(f) ? 'png' : /webp$/i.test(f) ? 'webp' : 'jpeg'};base64,` + fs.readFileSync(path.join(pd, f)).toString('base64')) : [];
/* app icon: icon/icon-180.png (iPhone home screen, browser tab) and icon/icon-512.jpg (Android) */
const uri = (f, t) => `data:image/${t};base64,` + fs.readFileSync(path.join(root, 'icon', f)).toString('base64'), icon180 = uri('icon-180.png', 'png'), icon512 = uri('icon-512.jpg', 'jpeg');
if (/<\/script/i.test(js)) throw Error('script tag inside source');
new Function(js); // syntax check
const html = `<!DOCTYPE html>
<!-- Midnight Motel: Rain Over Mashhad / متل نیمه‌شب: باران روی مشهد
     One file: code, art, sound and story are generated right here. No downloads, no CDN, no trackers.
     The co-op server address is the RELAY_URL constant at the top of the script. -->
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<title>متل نیمه‌شب: باران روی مشهد</title>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover, interactive-widget=overlays-content">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="متل نیمه‌شب">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#05070c">
<meta name="color-scheme" content="dark">
<meta name="description" content="بازی ترسناک دونفره‌ی آنلاین: شش فصل، دو رفیق، یک مدیر شب که همه‌چیز را می‌شنود.">
<link rel="apple-touch-icon" sizes="180x180" href="${icon180}">
<style>html,body{margin:0;background:#05070c}</style>
<script>
/* the manifest is made here, so the file stays self-contained */
(function(){try{
var add=function(rel,href,sizes){var l=document.createElement('link');l.rel=rel;l.href=href;if(sizes)l.sizes=sizes;document.head.appendChild(l);};var i180=document.querySelector('link[rel=apple-touch-icon]').href,i512='${icon512}';add('icon',i180);
if(/^https?:/.test(location.protocol)){var u=location.origin+location.pathname;add('manifest','data:application/manifest+json,'+encodeURIComponent(JSON.stringify({name:'متل نیمه‌شب',short_name:'متل نیمه‌شب',id:u,start_url:u,scope:u,display:'fullscreen',display_override:['fullscreen','standalone'],orientation:'any',background_color:'#05070c',theme_color:'#05070c',lang:'fa',dir:'rtl',icons:[{src:i180,sizes:'180x180',type:'image/png'},{src:i512,sizes:'512x512',type:'image/jpeg'}]})));}
}catch(e){}})();
</script>
</head>
<body>
<noscript>JavaScript is required. / برای بازی جاوااسکریپت لازم است.</noscript>
<script>
(() => { 'use strict';
const POSTERS = ${JSON.stringify(posters)};
${js}
})();
</script>
</body>
</html>
`;
fs.mkdirSync(path.join(root, 'game'), { recursive: true }); fs.writeFileSync(path.join(root, 'game/index.html'), html); console.log('game/index.html', (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB, ' + posters.length + ' channel photos');
