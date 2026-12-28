// 二頭身可愛貓咪＆夥伴（全部原創向量圖）
const CHARS = {
  orange: { name: '橘貓', fur: '#ffb45c', ear: 'cat', mark: '#e98a2b' },
  calico: { name: '三花貓', fur: '#fff6e8', ear: 'cat', patch: ['#f4a14a', '#6b4a3a'] },
  black:  { name: '黑貓', fur: '#55506a', ear: 'cat', eye: '#ffe27a' },
  white:  { name: '白貓', fur: '#ffffff', ear: 'cat' },
  tabby:  { name: '虎斑貓', fur: '#c9b49a', ear: 'cat', mark: '#7d6650' },
  shiba:  { name: '柴犬', fur: '#eea455', ear: 'dog', muzzle: '#fff4e0' },
  rabbit: { name: '兔兔', fur: '#ffe4ec', ear: 'rabbit' },
  panda:  { name: '熊貓', fur: '#ffffff', ear: 'round', earColor: '#3d3540', patchEye: '#3d3540' },
  penguin:{ name: '企鵝', fur: '#4a5a78', ear: 'none', face: '#ffffff', beak: true },
  hamster:{ name: '倉鼠', fur: '#f7d08a', ear: 'round', muzzle: '#fffaf0' }
};
const COLORS = ['#ff7a9a', '#5ab8ff', '#63cf8b', '#ffc93c', '#b28dff', '#ff8a4c'];
// 賽車手造型：頭盔、賽車服、手套（半身）
let artId = 0;
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join(''); }
const outfitOf = game => game === 'penguin' ? 'snow' : '';
function chibi(kind = 'orange', color = COLORS[0], size = 80, mood = 'happy', outfit = '') {
  const snow = outfit === 'snow';
  const c = CHARS[kind] || CHARS.orange, L = '#3f2a24', ec = c.earColor || c.fur, u = 'a' + (artId++) + Math.random().toString(36).slice(2, 6);
  const rg = (id, col) => `<radialGradient id="${u}${id}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${shade(col, .45)}"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -.22)}"/></radialGradient>`;
  const earShape = {
    cat: `<path d="M17 52 Q8 8 17 5 Q28 6 48 28Z M103 52 Q112 8 103 5 Q92 6 72 28Z" fill="${ec}"/><path d="M20 37 Q16 14 21 13 L36 27Z M100 37 Q104 14 99 13 L84 27Z" fill="#ffabc0" stroke="none"/>`,
    dog: `<path d="M15 54 Q6 10 20 7 Q34 10 48 28Z M105 54 Q114 10 100 7 Q86 10 72 28Z" fill="${ec}"/><path d="M20 38 Q16 18 23 16 L36 28Z M100 38 Q104 18 97 16 L84 28Z" fill="#fff0dc" stroke="none"/>`,
    rabbit: `<g fill="${ec}"><ellipse cx="31" cy="21" rx="11" ry="23" transform="rotate(-22 31 21)"/><ellipse cx="89" cy="21" rx="11" ry="23" transform="rotate(22 89 21)"/></g><g fill="#ffabc0" stroke="none"><ellipse cx="31" cy="21" rx="4.5" ry="15" transform="rotate(-22 31 21)"/><ellipse cx="89" cy="21" rx="4.5" ry="15" transform="rotate(22 89 21)"/></g>`,
    round: `<g fill="${ec}"><circle cx="23" cy="27" r="15"/><circle cx="97" cy="27" r="15"/></g>`,
    none: ''
  }[c.ear];
  const eye = x => `<ellipse cx="${x}" cy="68" rx="9.5" ry="11.5" fill="url(#${u}e)" stroke="${L}" stroke-width="2"/><circle cx="${x + 3}" cy="63" r="4" fill="#fff"/><circle cx="${x - 3.5}" cy="73" r="2" fill="#fff"/>`;
  const eyes = mood === 'sad' ? `<path d="M34 66 l14 6 M86 66 l-14 6" stroke="${L}" stroke-width="4.5" stroke-linecap="round"/>`
    : eye(42) + eye(78) + `<path d="M32 55 q9 -5 19 1 M88 55 q-9 -5 -19 1" fill="none" stroke="${L}" stroke-width="3" stroke-linecap="round"/>`;
  const mouth = c.beak ? `<path d="M51 78 Q60 73 69 78 Q60 90 51 78Z" fill="#ffab3d" stroke="${L}" stroke-width="2.5"/>`
    : `<path d="M57 78 q3 -2 6 0 l-3 3.5Z" fill="#d9536c"/><path d="M50 83 q10 12 20 0Z" fill="#8c2f3f" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/><path d="M56 88 q4 -3 8 0 q-4 3 -8 0Z" fill="#ff8fa3"/>`;
  const glove = `url(#${u}g)`;
  return `<svg class="chibi" viewBox="0 0 120 150" width="${size}" height="${size * 1.25}">
  <defs>${rg('f', c.fur)}${rg('h', color)}${rg('g', snow ? '#d9364a' : '#4a4356')}<linearGradient id="${u}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1420"/><stop offset="1" stop-color="${c.eye || '#7a4a35'}"/></linearGradient></defs>
  <ellipse cx="60" cy="146" rx="40" ry="4" fill="rgba(0,0,0,.15)"/>
  ${snow ? `<circle cx="60" cy="68" r="55" fill="url(#${u}h)" stroke="${L}" stroke-width="3"/><circle cx="60" cy="68" r="49" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="3 7" stroke-linecap="round"/>` : ''}
  <g stroke="${L}" stroke-width="3" stroke-linejoin="round">
   ${snow ? `<path d="M22 146 Q22 104 46 98 L74 98 Q98 104 98 146Z" fill="url(#${u}h)"/><path d="M60 112 V146" fill="none" stroke-width="2"/><circle cx="53" cy="124" r="3" fill="#a9713f"/><circle cx="53" cy="136" r="3" fill="#a9713f"/><path d="M24 141 Q60 135 96 141 L97 148 Q60 143 23 148Z" fill="#fff"/>` : `   <path d="M26 146 Q24 106 46 100 L74 100 Q96 106 94 146Z" fill="url(#${u}h)"/>
   <path d="M48 101 L60 116 L72 101" fill="#fff"/><path d="M60 116 V146" fill="none" stroke="#fff" stroke-width="7"/><path d="M60 116 V146" fill="none" stroke-width="1.5"/>
   <path d="M36 112 L30 146 M84 112 L90 146" fill="none" stroke="#fff" stroke-width="5"/>
   <circle cx="76" cy="124" r="7" fill="#ffd966" stroke-width="2"/>`}
   <ellipse cx="60" cy="68" rx="45" ry="39" fill="url(#${u}f)"/>
  </g>
  ${c.patch ? `<path d="M20 58 Q30 40 48 46 Q40 66 18 72Z" fill="${c.patch[0]}"/><path d="M100 58 Q92 42 74 46 Q82 68 102 72Z" fill="${c.patch[1]}"/>` : ''}
  ${c.face ? `<path d="M60 56 C46 38 22 50 26 74 C30 112 90 112 94 74 C98 50 74 38 60 56Z" fill="${c.face}"/>` : ''}
  ${c.patchEye ? `<g fill="${c.patchEye}"><ellipse cx="40" cy="69" rx="14" ry="16" transform="rotate(25 40 69)"/><ellipse cx="80" cy="69" rx="14" ry="16" transform="rotate(-25 80 69)"/></g>` : ''}
  ${c.muzzle ? `<ellipse cx="60" cy="86" rx="24" ry="17" fill="${c.muzzle}"/>` : ''}
  ${snow ? `<path d="M17 52 C16 8 104 8 103 52 Q82 40 60 40 Q38 40 17 52Z" fill="url(#${u}h)" stroke="${L}" stroke-width="3"/><path d="M15 54 Q60 30 105 54" fill="none" stroke="${L}" stroke-width="14" stroke-linecap="round"/><path d="M15 54 Q60 30 105 54" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="14" r="11" fill="#fff" stroke="${L}" stroke-width="3"/><g stroke="#fff" stroke-width="2.5" stroke-linecap="round"><path d="M60 24 v13 M54 27 l12 7 M66 27 l-12 7"/></g>` : `  <path d="M13 62 C8 2 112 2 107 62 Q84 44 60 44 Q36 44 13 62Z" fill="url(#${u}h)" stroke="${L}" stroke-width="3"/>
  <path d="M51 17 Q60 15 69 17 L66 44 H54Z" fill="#fff"/><path d="M60 22 l2.6 5.4 6 .8 -4.3 4.2 1 6 -5.3 -2.8 -5.3 2.8 1 -6 -4.3 -4.2 6 -.8Z" fill="#ffc400"/>
  <path d="M19 50 Q60 31 101 50" fill="none" stroke="#9be4ff" stroke-width="8" stroke-linecap="round" opacity=".92"/><path d="M28 45 Q42 39 52 39" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="32" cy="24" rx="10" ry="5" fill="#fff" opacity=".6" transform="rotate(-35 32 24)"/>`}
  <g stroke="${L}" stroke-width="3" stroke-linejoin="round">${earShape}</g>
  ${eyes}${mouth}
  <g fill="#ff7f9f" opacity=".5"><ellipse cx="25" cy="82" rx="8" ry="5"/><ellipse cx="95" cy="82" rx="8" ry="5"/></g>
  <g stroke="${L}" stroke-width="3" stroke-linejoin="round">
   ${snow ? `<path d="M34 98 Q60 112 86 98 L88 108 Q60 124 32 108Z" fill="#e8455a"/><path d="M72 112 L84 110 L86 132 L74 134Z" fill="#e8455a"/><path d="M76 120 h9 M76 127 h9" stroke="#fff" fill="none"/><path d="M22 92 Q38 108 22 122 Q6 108 22 92Z M22 120 L12 132 H32Z" fill="#8fd3f4"/><circle cx="22" cy="102" r="2.5" fill="${L}" stroke="none"/>` : `   <g stroke="#8a5a00" stroke-width="2.5"><path d="M11 101 H3 Q2 115 14 116 M33 101 H41 Q42 115 30 116" fill="none" stroke="#e8a400" stroke-width="4"/><path d="M9 96 H35 Q35 119 22 121 Q9 119 9 96Z" fill="#ffd23f"/><path d="M18 120 H26 V128 H18Z" fill="#e8a400"/></g>
   <path d="M22 100 l2.2 4.6 5 .6 -3.7 3.5 1 5 -4.5 -2.5 -4.5 2.5 1 -5 -3.7 -3.5 5 -.6Z" fill="#fff" stroke="none"/>`}
   <circle cx="23" cy="132" r="12" fill="${glove}"/><path d="M15 141 l16 -1" fill="none" stroke="#fff" stroke-width="4"/>
   ${snow ? `<circle cx="36" cy="125" r="6" fill="${glove}"/><circle cx="84" cy="124" r="6" fill="${glove}"/><circle cx="23" cy="132" r="12" fill="${glove}"/><path d="M15 141 l16 -1" fill="none" stroke="#fff" stroke-width="6"/>` : ''}
   <circle cx="97" cy="131" r="12" fill="${glove}"/><path d="M89 140 l16 -1" fill="none" stroke="#fff" stroke-width="4"/>
  </g>
 </svg>`;
}
function car(kind, color, size = 56) {
  return `<div style="position:relative;width:${size * 1.5}px;height:${size}px">
  <div style="position:absolute;left:${size * .38}px;bottom:${size * .22}px">${chibi(kind, color, size * .66)}</div>
  <svg style="position:absolute;bottom:0;left:0" width="${size * 1.5}" height="${size * .55}" viewBox="0 0 90 33"><path d="M4 12 Q6 4 18 6 H62 Q86 8 87 20 Q87 25 80 25 H8 Q3 24 4 12Z" fill="${color}" stroke="#5a3b2e" stroke-width="2.5"/><g fill="#4a3b45" stroke="#fff" stroke-width="2"><circle cx="21" cy="25" r="7"/><circle cx="68" cy="25" r="7"/></g></svg></div>`;
}
// 數學魔王（原創向量圖）
function dragon(hurt) {
  return hurt ? `<svg viewBox="0 0 300 260" width="270" class="bob boss-king"><defs>
<linearGradient id="bkCape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b2ff7"/><stop offset="1" stop-color="#2a0a5e"/></linearGradient>
<linearGradient id="bkArm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#565b8f"/><stop offset=".5" stop-color="#262a52"/><stop offset="1" stop-color="#11132b"/></linearGradient>
<linearGradient id="bkGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset="1" stop-color="#e59a16"/></linearGradient>
<radialGradient id="bkOrb"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#6ff3ff"/><stop offset="1" stop-color="#1668d8"/></radialGradient>
<radialGradient id="bkAura"><stop offset="0" stop-color="#c46bff" stop-opacity=".7"/><stop offset="1" stop-color="#c46bff" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="150" cy="135" rx="145" ry="125" fill="url(#bkAura)"/>
<g stroke="#1b0f33" stroke-width="3.5" stroke-linejoin="round">
<path d="M92 130 C40 150 30 215 14 250 L58 232 L76 255 L108 232 L150 256 L192 232 L224 255 L242 232 L286 250 C270 215 260 150 208 130Z" fill="url(#bkCape)"/>
<path d="M96 138 L64 78 L112 122Z M204 138 L236 78 L188 122Z" fill="url(#bkCape)"/>
<path d="M112 150 L104 215 L120 252 L142 252 L150 214 L158 252 L180 252 L196 215 L188 150Z" fill="url(#bkArm)"/>
<path d="M118 252h24l-3-16h-19zM158 252h24l-2-16h-19z" fill="url(#bkGold)"/>
<path d="M108 138 Q150 122 192 138 L182 196 L150 212 L118 196Z" fill="url(#bkArm)"/>
<path d="M118 190 L150 204 L182 190 L180 202 L150 218 L120 202Z" fill="url(#bkGold)"/>
<circle cx="150" cy="166" r="17" fill="url(#bkGold)"/>
<path d="M141 157l18 18M159 157l-18 18" stroke="#7a1f6e" stroke-width="6" stroke-linecap="round"/>
<path d="M112 140 Q76 122 62 158 Q88 150 108 170Z M188 140 Q224 122 238 158 Q212 150 192 170Z" fill="url(#bkArm)"/>
<path d="M62 158 L52 134 L80 142Z M238 158 L248 134 L220 142Z" fill="url(#bkGold)"/>
<path d="M74 160 L56 196 L72 204 L96 170Z M226 160 L240 190 L224 200 L204 170Z" fill="url(#bkArm)"/>
<circle cx="62" cy="202" r="12" fill="#c9b3ff"/><circle cx="234" cy="196" r="12" fill="#c9b3ff"/>
<path d="M104 70 C78 62 62 38 66 8 C76 34 94 44 116 50Z M196 70 C222 62 238 38 234 8 C224 34 206 44 184 50Z" fill="url(#bkGold)"/>
<path d="M104 92 Q96 44 150 42 Q204 44 196 92 L206 122 L186 112 L180 132 L120 132 L114 112 L94 122Z" fill="#20123f"/>
<path d="M114 86 Q114 62 150 62 Q186 62 186 86 Q188 120 150 142 Q112 120 114 86Z" fill="#d9c8ff"/>
<path d="M112 90 Q108 52 150 52 Q192 52 188 90 L172 72 L166 88 L150 68 L136 90 L128 72Z" fill="#20123f"/>
<path d="M112 58 L106 22 L130 40 L150 8 L170 40 L194 22 L188 58 Q150 46 112 58Z" fill="url(#bkGold)"/>
<path d="M150 28v18M141 37h18" stroke="#7a1f6e" stroke-width="5" stroke-linecap="round"/>
<circle cx="120" cy="45" r="4" fill="#ff5d8f"/><circle cx="180" cy="45" r="4" fill="#6ff3ff"/>
<path d="M250 250 L264 72" stroke="#1b0f33" stroke-width="11" stroke-linecap="round"/><path d="M250 250 L264 72" stroke="#e5a52a" stroke-width="5" stroke-linecap="round"/>
<path d="M242 66 Q238 34 266 26 Q294 36 288 68 Q266 90 242 66Z" fill="url(#bkGold)"/>
<circle cx="265" cy="55" r="19" fill="url(#bkOrb)"/>
<path d="M258 48l14 14M272 48l-14 14" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
<path d="M116 86 L144 94 M184 86 L156 94" stroke="#1b0f33" stroke-width="5" stroke-linecap="round"/>
<path d="M122 92l18 7-18 6M178 92l-18 7 18 6" fill="none" stroke="#ffe66b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M136 128q14-9 28 0" fill="none" stroke="#1b0f33" stroke-width="3.5" stroke-linecap="round"/>
<g font-family="Arial,sans-serif" font-weight="900" fill="#ffe66b" stroke="#1b0f33" stroke-width="3" paint-order="stroke"><text x="18" y="110" font-size="34">×</text><text x="40" y="66" font-size="22" fill="#6ff3ff">9</text><text x="272" y="140" font-size="26" fill="#ff8fc7">÷</text><text x="16" y="178" font-size="20" fill="#ff8fc7">72</text></g></svg>` : `<svg viewBox="0 0 300 260" width="270" class="bob boss-king"><defs>
<linearGradient id="bkCape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b2ff7"/><stop offset="1" stop-color="#2a0a5e"/></linearGradient>
<linearGradient id="bkArm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#565b8f"/><stop offset=".5" stop-color="#262a52"/><stop offset="1" stop-color="#11132b"/></linearGradient>
<linearGradient id="bkGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset="1" stop-color="#e59a16"/></linearGradient>
<radialGradient id="bkOrb"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#6ff3ff"/><stop offset="1" stop-color="#1668d8"/></radialGradient>
<radialGradient id="bkAura"><stop offset="0" stop-color="#c46bff" stop-opacity=".7"/><stop offset="1" stop-color="#c46bff" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="150" cy="135" rx="145" ry="125" fill="url(#bkAura)"/>
<g stroke="#1b0f33" stroke-width="3.5" stroke-linejoin="round">
<path d="M92 130 C40 150 30 215 14 250 L58 232 L76 255 L108 232 L150 256 L192 232 L224 255 L242 232 L286 250 C270 215 260 150 208 130Z" fill="url(#bkCape)"/>
<path d="M96 138 L64 78 L112 122Z M204 138 L236 78 L188 122Z" fill="url(#bkCape)"/>
<path d="M112 150 L104 215 L120 252 L142 252 L150 214 L158 252 L180 252 L196 215 L188 150Z" fill="url(#bkArm)"/>
<path d="M118 252h24l-3-16h-19zM158 252h24l-2-16h-19z" fill="url(#bkGold)"/>
<path d="M108 138 Q150 122 192 138 L182 196 L150 212 L118 196Z" fill="url(#bkArm)"/>
<path d="M118 190 L150 204 L182 190 L180 202 L150 218 L120 202Z" fill="url(#bkGold)"/>
<circle cx="150" cy="166" r="17" fill="url(#bkGold)"/>
<path d="M141 157l18 18M159 157l-18 18" stroke="#7a1f6e" stroke-width="6" stroke-linecap="round"/>
<path d="M112 140 Q76 122 62 158 Q88 150 108 170Z M188 140 Q224 122 238 158 Q212 150 192 170Z" fill="url(#bkArm)"/>
<path d="M62 158 L52 134 L80 142Z M238 158 L248 134 L220 142Z" fill="url(#bkGold)"/>
<path d="M74 160 L56 196 L72 204 L96 170Z M226 160 L240 190 L224 200 L204 170Z" fill="url(#bkArm)"/>
<circle cx="62" cy="202" r="12" fill="#c9b3ff"/><circle cx="234" cy="196" r="12" fill="#c9b3ff"/>
<path d="M104 70 C78 62 62 38 66 8 C76 34 94 44 116 50Z M196 70 C222 62 238 38 234 8 C224 34 206 44 184 50Z" fill="url(#bkGold)"/>
<path d="M104 92 Q96 44 150 42 Q204 44 196 92 L206 122 L186 112 L180 132 L120 132 L114 112 L94 122Z" fill="#20123f"/>
<path d="M114 86 Q114 62 150 62 Q186 62 186 86 Q188 120 150 142 Q112 120 114 86Z" fill="#d9c8ff"/>
<path d="M112 90 Q108 52 150 52 Q192 52 188 90 L172 72 L166 88 L150 68 L136 90 L128 72Z" fill="#20123f"/>
<path d="M112 58 L106 22 L130 40 L150 8 L170 40 L194 22 L188 58 Q150 46 112 58Z" fill="url(#bkGold)"/>
<path d="M150 28v18M141 37h18" stroke="#7a1f6e" stroke-width="5" stroke-linecap="round"/>
<circle cx="120" cy="45" r="4" fill="#ff5d8f"/><circle cx="180" cy="45" r="4" fill="#6ff3ff"/>
<path d="M250 250 L264 72" stroke="#1b0f33" stroke-width="11" stroke-linecap="round"/><path d="M250 250 L264 72" stroke="#e5a52a" stroke-width="5" stroke-linecap="round"/>
<path d="M242 66 Q238 34 266 26 Q294 36 288 68 Q266 90 242 66Z" fill="url(#bkGold)"/>
<circle cx="265" cy="55" r="19" fill="url(#bkOrb)"/>
<path d="M258 48l14 14M272 48l-14 14" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
<path d="M116 86 L144 94 M184 86 L156 94" stroke="#1b0f33" stroke-width="5" stroke-linecap="round"/>
<path d="M118 92 L143 99 Q134 110 122 104Z M182 92 L157 99 Q166 110 178 104Z" fill="#ffe66b" stroke="#1b0f33" stroke-width="2.5"/><path d="M131 97v8M169 97v8" stroke="#8a1038" stroke-width="3.5" stroke-linecap="round"/><path d="M134 122q16 11 34-4" fill="none" stroke="#1b0f33" stroke-width="3.5" stroke-linecap="round"/><path d="M157 126l4 8 4-11z" fill="#fff" stroke="#1b0f33" stroke-width="1.5"/>
<g font-family="Arial,sans-serif" font-weight="900" fill="#ffe66b" stroke="#1b0f33" stroke-width="3" paint-order="stroke"><text x="18" y="110" font-size="34">×</text><text x="40" y="66" font-size="22" fill="#6ff3ff">9</text><text x="272" y="140" font-size="26" fill="#ff8fc7">÷</text><text x="16" y="178" font-size="20" fill="#ff8fc7">72</text></g></svg>`;
}
