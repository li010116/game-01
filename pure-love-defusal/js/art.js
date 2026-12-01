/**
 * Dual-layer Anime Art Manager for 《纯爱战神：紧急拆雷》
 * - Automatically uses user's custom PNG/JPG/WEBP assets registered in js/art-manifest.js
 * - Ships crisp, expressive, hand-crafted SVG anime portraits, 8 expressions, 4 chibis,
 *   full standing sprite, and rival portrait as zero-dependency fallbacks (usable in <img> and Canvas!)
 */
import { CUSTOM_ART } from './art-manifest.js';

function svgToDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

function sakuraHairClip(cx = 76, cy = 78, scale = 1) {
  return `
    <g transform="translate(${cx},${cy}) scale(${scale})">
      <g fill="#FF8BB3" stroke="#C83E6D" stroke-width="1.4">
        <ellipse cx="0" cy="-7" rx="4.2" ry="6.2"/>
        <ellipse cx="6.6" cy="-2.2" rx="4.2" ry="6.2" transform="rotate(72 6.6 -2.2)"/>
        <ellipse cx="4.1" cy="5.7" rx="4.2" ry="6.2" transform="rotate(144 4.1 5.7)"/>
        <ellipse cx="-4.1" cy="5.7" rx="4.2" ry="6.2" transform="rotate(216 -4.1 5.7)"/>
        <ellipse cx="-6.6" cy="-2.2" rx="4.2" ry="6.2" transform="rotate(288 -6.6 -2.2)"/>
      </g>
      <circle cx="0" cy="0" r="3.1" fill="#FFF2B2" stroke="#D97706" stroke-width="1"/>
    </g>
  `;
}

function buildHeroineExpressionSvg(mood = 'happy') {
  const bgPalettes = {
    happy: ['#FFF4F8', '#FFD9E7'],
    blush: ['#FFE7F0', '#FFC1D6'],
    pout:  ['#FFF1EE', '#FFD3C8'],
    panic: ['#EEF6FF', '#CDE4FF'],
    cry:   ['#EEF2FF', '#CED8FF'],
    shock: ['#FFF7E6', '#FFE0A3'],
    smug:  ['#FFF3FA', '#F7D2EE'],
    love:  ['#FFE8F3', '#FFB8DA']
  };
  const [bg1, bg2] = bgPalettes[mood] || bgPalettes.happy;

  // Eye & mouth & fx variations per expression
  let eyes = '';
  let brows = '';
  let mouth = '';
  let blush = '';
  let fx = '';

  const baseEye = (cx, cy, pupilDx = 0, pupilDy = 0, irisColor = '#D94B7A') => `
    <ellipse cx="${cx}" cy="${cy}" rx="12.5" ry="13.5" fill="#FFFFFF"/>
    <ellipse cx="${cx + pupilDx}" cy="${cy + 1 + pupilDy}" rx="8.8" ry="10.2" fill="${irisColor}"/>
    <ellipse cx="${cx + pupilDx}" cy="${cy + 4.5 + pupilDy}" rx="7.2" ry="5.5" fill="#FFB38A" opacity="0.72"/>
    <circle cx="${cx + pupilDx}" cy="${cy + 1.5 + pupilDy}" r="4.3" fill="#2A1636"/>
    <circle cx="${cx - 3.6 + pupilDx * 0.5}" cy="${cy - 3.6}" r="3.4" fill="#FFFFFF"/>
    <circle cx="${cx + 4.2 + pupilDx * 0.5}" cy="${cy + 4.2}" r="1.7" fill="#FFFFFF"/>
    <path d="M${cx - 13} ${cy - 6} Q${cx} ${cy - 15} ${cx + 13} ${cy - 5}" fill="none" stroke="#1E1B3A" stroke-width="3.6" stroke-linecap="round"/>
  `;

  switch (mood) {
    case 'blush':
      brows = `
        <path d="M77 95 Q89 90 100 97" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M120 97 Q131 90 143 95" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
      `;
      eyes = baseEye(89, 114, 3.2, 0.5) + baseEye(131, 114, 3.2, 0.5);
      blush = `
        <ellipse cx="78" cy="133" rx="15" ry="7.5" fill="#FF5C8D" opacity="0.48"/>
        <ellipse cx="142" cy="133" rx="15" ry="7.5" fill="#FF5C8D" opacity="0.48"/>
        <path d="M71 131 L76 135 M77 130 L82 135 M83 131 L88 135" stroke="#FF2E6E" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M132 131 L137 135 M138 130 L143 135 M144 131 L149 135" stroke="#FF2E6E" stroke-width="1.6" stroke-linecap="round"/>
      `;
      mouth = `<path d="M103 142 Q107 139 110 142 Q113 145 117 141" fill="none" stroke="#B84A69" stroke-width="2.3" stroke-linecap="round"/>`;
      fx = `
        <g fill="#FFFFFF" stroke="#FF8BB3" stroke-width="1.6" opacity="0.92">
          <circle cx="176" cy="56" r="10"/><circle cx="187" cy="52" r="8"/><circle cx="182" cy="44" r="7"/>
          <circle cx="42" cy="64" r="7"/><circle cx="34" cy="58" r="5"/>
        </g>
      `;
      break;

    case 'pout':
      brows = `
        <path d="M76 94 L101 101" fill="none" stroke="#251F42" stroke-width="2.7" stroke-linecap="round"/>
        <path d="M144 94 L119 101" fill="none" stroke="#251F42" stroke-width="2.7" stroke-linecap="round"/>
      `;
      eyes = baseEye(89, 114, -2.2, -1) + baseEye(131, 114, -2.2, -1);
      blush = `
        <ellipse cx="79" cy="134" rx="12" ry="7" fill="#FF6B93" opacity="0.4"/>
        <ellipse cx="141" cy="134" rx="12" ry="7" fill="#FF6B93" opacity="0.4"/>
      `;
      mouth = `
        <path d="M104 142 Q110 139 116 142" fill="none" stroke="#A63F5D" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M84 144 Q77 140 81 133" fill="none" stroke="#E08B80" stroke-width="1.8" stroke-linecap="round"/>
      `;
      fx = `
        <path d="M168 48 L175 55 M175 48 L168 55" stroke="#FF4B6E" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M180 42 L185 47 M185 42 L180 47" stroke="#FF4B6E" stroke-width="2.2" stroke-linecap="round"/>
      `;
      break;

    case 'panic':
      brows = `
        <path d="M75 96 Q88 86 101 94" fill="none" stroke="#251F42" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M119 94 Q132 86 145 96" fill="none" stroke="#251F42" stroke-width="2.5" stroke-linecap="round"/>
      `;
      eyes = `
        <ellipse cx="89" cy="114" rx="13" ry="14" fill="#FFFFFF" stroke="#1E1B3A" stroke-width="2.6"/>
        <circle cx="89" cy="115" r="4.5" fill="#D94B7A"/><circle cx="89" cy="115" r="2.2" fill="#1E1B3A"/>
        <ellipse cx="131" cy="114" rx="13" ry="14" fill="#FFFFFF" stroke="#1E1B3A" stroke-width="2.6"/>
        <circle cx="131" cy="115" r="4.5" fill="#D94B7A"/><circle cx="131" cy="115" r="2.2" fill="#1E1B3A"/>
      `;
      blush = `<ellipse cx="78" cy="133" rx="10" ry="5" fill="#FF7EA3" opacity="0.26"/><ellipse cx="142" cy="133" rx="10" ry="5" fill="#FF7EA3" opacity="0.26"/>`;
      mouth = `<path d="M100 144 Q105 137 110 143 Q115 137 120 144 Q115 151 110 148 Q105 151 100 144 Z" fill="#FF809D" stroke="#A63F5D" stroke-width="2"/>`;
      fx = `
        <path d="M164 84 C164 84 174 98 174 105 A10 10 0 1 1 154 105 C154 98 164 84 164 84 Z" fill="#7DD3FC" stroke="#0284C7" stroke-width="2"/>
        <circle cx="161" cy="103" r="2.2" fill="#FFFFFF"/>
      `;
      break;

    case 'cry':
      brows = `
        <path d="M77 98 Q89 92 101 91" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M119 91 Q131 92 143 98" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
      `;
      eyes = baseEye(89, 115, 0, 1.5, '#C95689') + baseEye(131, 115, 0, 1.5, '#C95689') + `
        <ellipse cx="89" cy="126" rx="10" ry="3.6" fill="#BAE6FD" opacity="0.88"/>
        <ellipse cx="131" cy="126" rx="10" ry="3.6" fill="#BAE6FD" opacity="0.88"/>
        <path d="M79 128 C76 136 78 142 82 142 C86 142 86 135 83 128 Z" fill="#7DD3FC"/>
        <path d="M141 128 C144 136 142 142 138 142 C134 142 134 135 137 128 Z" fill="#7DD3FC"/>
      `;
      blush = `<ellipse cx="79" cy="133" rx="11" ry="5.5" fill="#FF739B" opacity="0.34"/><ellipse cx="141" cy="133" rx="11" ry="5.5" fill="#FF739B" opacity="0.34"/>`;
      mouth = `<path d="M103 145 Q110 139 117 145" fill="none" stroke="#A63F5D" stroke-width="2.4" stroke-linecap="round"/>`;
      fx = `<path d="M24 34 L34 62 M38 28 L44 54 M186 28 L178 56" stroke="#818CF8" stroke-width="2.5" stroke-linecap="round" opacity="0.55"/>`;
      break;

    case 'shock':
      brows = `
        <path d="M76 88 Q89 82 100 88" fill="none" stroke="#251F42" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M120 88 Q131 82 144 88" fill="none" stroke="#251F42" stroke-width="2.5" stroke-linecap="round"/>
      `;
      eyes = `
        <ellipse cx="89" cy="113" rx="14" ry="15" fill="#FFFFFF" stroke="#1E1B3A" stroke-width="2.8"/>
        <circle cx="89" cy="113" r="7.5" fill="none" stroke="#D94B7A" stroke-width="2.2"/>
        <circle cx="89" cy="113" r="3" fill="#1E1B3A"/>
        <ellipse cx="131" cy="113" rx="14" ry="15" fill="#FFFFFF" stroke="#1E1B3A" stroke-width="2.8"/>
        <circle cx="131" cy="113" r="7.5" fill="none" stroke="#D94B7A" stroke-width="2.2"/>
        <circle cx="131" cy="113" r="3" fill="#1E1B3A"/>
      `;
      mouth = `<ellipse cx="110" cy="144" rx="7.5" ry="9.5" fill="#FF7D9E" stroke="#9D3756" stroke-width="2.2"/>`;
      fx = `
        <path d="M26 42 L44 58 M194 42 L176 58 M18 82 L38 86 M202 82 L182 86" stroke="#F59E0B" stroke-width="3.2" stroke-linecap="round"/>
      `;
      break;

    case 'smug':
      brows = `
        <path d="M76 96 Q89 91 102 98" fill="none" stroke="#251F42" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M118 98 Q131 90 144 95" fill="none" stroke="#251F42" stroke-width="2.6" stroke-linecap="round"/>
      `;
      eyes = `
        ${baseEye(89, 116, 1, -1)}
        ${baseEye(131, 116, 1, -1)}
        <rect x="73" y="100" width="32" height="10" fill="#FFE6D8"/>
        <rect x="115" y="100" width="32" height="10" fill="#FFE6D8"/>
        <path d="M75 110 Q89 107 103 111" fill="none" stroke="#1E1B3A" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M117 111 Q131 107 145 110" fill="none" stroke="#1E1B3A" stroke-width="3.4" stroke-linecap="round"/>
      `;
      blush = `<ellipse cx="80" cy="133" rx="10" ry="5" fill="#FF739B" opacity="0.32"/><ellipse cx="140" cy="133" rx="10" ry="5" fill="#FF739B" opacity="0.32"/>`;
      mouth = `<path d="M101 141 Q106 146 110 141 Q114 146 119 139" fill="none" stroke="#A63F5D" stroke-width="2.4" stroke-linecap="round"/>`;
      fx = `<path d="M174 36 L178 46 L188 50 L178 54 L174 64 L170 54 L160 50 L170 46 Z" fill="#FBBF24" stroke="#D97706" stroke-width="1.2"/>`;
      break;

    case 'love':
      brows = `
        <path d="M76 92 Q89 85 101 92" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M119 92 Q131 85 144 92" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
      `;
      eyes = baseEye(89, 113, 0, 0, '#FF4785') + baseEye(131, 113, 0, 0, '#FF4785') + `
        <path d="M89 107 L91.2 112 L96.2 114 L91.2 116 L89 121 L86.8 116 L81.8 114 L86.8 112 Z" fill="#FFF7AE"/>
        <path d="M131 107 L133.2 112 L138.2 114 L133.2 116 L131 121 L128.8 116 L123.8 114 L128.8 112 Z" fill="#FFF7AE"/>
      `;
      blush = `<ellipse cx="78" cy="133" rx="14" ry="7" fill="#FF4D88" opacity="0.45"/><ellipse cx="142" cy="133" rx="14" ry="7" fill="#FF4D88" opacity="0.45"/>`;
      mouth = `<path d="M100 139 Q110 153 120 139 Z" fill="#FF6E9A" stroke="#9D3756" stroke-width="2"/>`;
      fx = `
        <path d="M174 44 C174 37 183 35 186 41 C189 35 198 37 198 44 C198 52 186 58 186 58 C186 58 174 52 174 44 Z" fill="#FF4D88"/>
        <path d="M26 52 C26 47 32 46 34 50 C36 46 42 47 42 52 C42 57 34 62 34 62 C34 62 26 57 26 52 Z" fill="#FF85B3"/>
      `;
      break;

    case 'happy':
    default:
      brows = `
        <path d="M77 94 Q89 88 101 94" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M119 94 Q131 88 143 94" fill="none" stroke="#251F42" stroke-width="2.4" stroke-linecap="round"/>
      `;
      eyes = baseEye(89, 114) + baseEye(131, 114);
      blush = `<ellipse cx="79" cy="133" rx="11" ry="5.5" fill="#FF739B" opacity="0.32"/><ellipse cx="141" cy="133" rx="11" ry="5.5" fill="#FF739B" opacity="0.32"/>`;
      mouth = `<path d="M102 140 Q110 148 118 140" fill="none" stroke="#A63F5D" stroke-width="2.5" stroke-linecap="round"/>`;
      fx = `<circle cx="182" cy="46" r="4" fill="#FF9EC0" opacity="0.8"/><circle cx="38" cy="54" r="3" fill="#FFB3CE" opacity="0.8"/>`;
      break;
  }

  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <linearGradient id="hairGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#272448"/>
          <stop offset="100%" stop-color="#141329"/>
        </linearGradient>
      </defs>
      <rect width="220" height="220" fill="url(#bg)"/>
      <circle cx="110" cy="108" r="88" fill="#FFFFFF" opacity="0.45"/>

      <!-- Back long straight black hair -->
      <path d="M40 94 C34 148 30 198 34 220 L186 220 C190 198 186 148 180 94 C174 40 146 18 110 18 C74 18 46 40 40 94 Z" fill="url(#hairGrad)"/>

      <!-- Navy sailor uniform shoulders -->
      <path d="M54 220 C58 184 82 172 110 172 C138 172 162 184 166 220 Z" fill="#252B5C"/>
      <!-- White sailor collar -->
      <path d="M74 176 L110 207 L146 176 L154 190 L110 220 L66 190 Z" fill="#FFFFFF"/>
      <path d="M78 180 L110 208 L142 180" fill="none" stroke="#252B5C" stroke-width="2.2"/>
      <!-- Pink ribbon bow -->
      <path d="M110 201 L95 194 L98 209 Z M110 201 L125 194 L122 209 Z" fill="#FF5C8D" stroke="#C83E6D" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M107 205 L101 220 M113 205 L119 220" stroke="#FF5C8D" stroke-width="5" stroke-linecap="round"/>
      <circle cx="110" cy="202" r="4.5" fill="#FF8BB3" stroke="#C83E6D" stroke-width="1.2"/>

      <!-- Neck -->
      <rect x="99" y="156" width="22" height="26" rx="9" fill="#FAD2BE"/>
      <path d="M99 162 Q110 171 121 162 L121 157 L99 157 Z" fill="#E7B59F" opacity="0.7"/>

      <!-- Face contour -->
      <path d="M62 96 C62 56 82 40 110 40 C138 40 158 56 158 96 C158 134 137 162 110 163 C83 162 62 134 62 96 Z" fill="#FFE6D8"/>

      <!-- Side hair locks (hime cut) -->
      <path d="M52 78 C49 124 52 162 62 186 C68 164 68 132 66 94 Z" fill="#1D1B38"/>
      <path d="M168 78 C171 124 168 162 158 186 C152 164 152 132 154 94 Z" fill="#1D1B38"/>

      <!-- Facial features -->
      ${blush}
      ${eyes}
      ${brows}
      <path d="M109 126 L110 130" stroke="#D9A089" stroke-width="1.8" stroke-linecap="round"/>
      ${mouth}

      <!-- Front bangs & glossy anime highlight -->
      <path d="M54 88 C58 38 82 22 110 22 C138 22 162 38 166 88 C156 80 147 84 140 91 C135 76 126 78 120 92 C114 75 104 75 98 92 C92 78 82 77 76 91 C69 83 62 81 54 88 Z" fill="url(#hairGrad)"/>
      <path d="M72 56 Q110 44 148 56" fill="none" stroke="#53508A" stroke-width="5.5" stroke-linecap="round" opacity="0.55"/>
      <path d="M84 52 Q110 45 136 52" fill="none" stroke="#A6A3E0" stroke-width="2" stroke-linecap="round" opacity="0.45"/>

      <!-- Signature Sakura Hairclip on left bangs -->
      ${sakuraHairClip(73, 71, 1.05)}

      <!-- Mood FX -->
      ${fx}
    </svg>
  `);
}

function buildChibiSvg(kind = 'welcome') {
  const moodMap = { welcome: 'happy', cheer: 'love', panic: 'panic', blush: 'blush' };
  const propSvg = {
    welcome: `
      <line x1="168" y1="62" x2="162" y2="152" stroke="#78350F" stroke-width="4" stroke-linecap="round"/>
      <path d="M167 64 L206 78 L166 98 Z" fill="#FF5C8D" stroke="#9D174D" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M179 77 C179 74 183 73 185 76 C187 73 191 74 191 77 C191 81 185 85 185 85 C185 85 179 81 179 77 Z" fill="#FFF"/>
    `,
    cheer: `
      <circle cx="44" cy="54" r="7" fill="#FF8BB3"/><circle cx="176" cy="48" r="6" fill="#FBBF24"/>
      <path d="M36 96 L48 84 M174 88 L188 76" stroke="#FF5C8D" stroke-width="4" stroke-linecap="round"/>
    `,
    panic: `
      <rect x="94" y="10" width="32" height="18" rx="9" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.4"/>
      <path d="M84 18 L72 12 M136 18 L148 12 M110 6 L110 0" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>
    `,
    blush: `
      <g fill="#FFFFFF" stroke="#FF8BB3" stroke-width="2">
        <circle cx="52" cy="44" r="11"/><circle cx="64" cy="40" r="9"/>
        <circle cx="168" cy="44" r="11"/><circle cx="156" cy="40" r="9"/>
      </g>
      <path d="M104 20 C104 14 111 13 114 18 C117 13 124 14 124 20 C124 27 114 33 114 33 C114 33 104 27 104 20 Z" fill="#FF4D88"/>
    `
  }[kind] || '';

  const faceEye = kind === 'cheer'
    ? `<path d="M77 96 Q87 86 97 96 M123 96 Q133 86 143 96" fill="none" stroke="#1E1B3A" stroke-width="3.6" stroke-linecap="round"/>`
    : kind === 'panic'
      ? `<circle cx="87" cy="95" r="9" fill="#FFF" stroke="#1E1B3A" stroke-width="2.5"/><circle cx="87" cy="95" r="3" fill="#1E1B3A"/><circle cx="133" cy="95" r="9" fill="#FFF" stroke="#1E1B3A" stroke-width="2.5"/><circle cx="133" cy="95" r="3" fill="#1E1B3A"/>`
      : `<circle cx="87" cy="95" r="8.5" fill="#D94B7A"/><circle cx="87" cy="95" r="4" fill="#1E1B3A"/><circle cx="84" cy="91" r="2.8" fill="#FFF"/>
         <circle cx="133" cy="95" r="8.5" fill="#D94B7A"/><circle cx="133" cy="95" r="4" fill="#1E1B3A"/><circle cx="130" cy="91" r="2.8" fill="#FFF"/>`;

  const mouth = kind === 'panic'
    ? `<ellipse cx="110" cy="116" rx="7" ry="8" fill="#FF7D9E" stroke="#9D3756" stroke-width="2"/>`
    : kind === 'blush'
      ? `<path d="M103 115 Q107 112 110 115 Q113 118 117 114" fill="none" stroke="#9D3756" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M101 112 Q110 123 119 112 Z" fill="#FF739B" stroke="#9D3756" stroke-width="2"/>`;

  const hands = kind === 'blush'
    ? `<circle cx="76" cy="114" r="11" fill="#FFE6D8" stroke="#3B2542" stroke-width="2.6"/><circle cx="144" cy="114" r="11" fill="#FFE6D8" stroke="#3B2542" stroke-width="2.6"/>`
    : `<circle cx="62" cy="154" r="10" fill="#FFE6D8" stroke="#3B2542" stroke-width="2.6"/><circle cx="158" cy="144" r="10" fill="#FFE6D8" stroke="#3B2542" stroke-width="2.6"/>`;

  void moodMap;
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
      <!-- Cute Chibi shadow -->
      <ellipse cx="110" cy="204" rx="46" ry="9" fill="#282A57" opacity="0.16"/>
      <!-- Chibi back hair -->
      <path d="M52 84 C44 134 46 168 58 184 L162 184 C174 168 176 134 168 84 C162 42 138 26 110 26 C82 26 58 42 52 84 Z" fill="#1F1D3D" stroke="#3B2542" stroke-width="3"/>
      <!-- Chibi sailor body & pleated skirt -->
      <path d="M74 186 L82 140 L138 140 L146 186 Z" fill="#252B5C" stroke="#3B2542" stroke-width="3" stroke-linejoin="round"/>
      <path d="M84 140 L110 162 L136 140 Z" fill="#FFFFFF"/>
      <circle cx="110" cy="157" r="6" fill="#FF5C8D"/>
      <!-- Chibi shoes -->
      <ellipse cx="94" cy="195" rx="11" ry="7" fill="#7C4A33" stroke="#3B2542" stroke-width="2.4"/>
      <ellipse cx="126" cy="195" rx="11" ry="7" fill="#7C4A33" stroke="#3B2542" stroke-width="2.4"/>
      <!-- Chibi round head -->
      <ellipse cx="110" cy="92" rx="52" ry="46" fill="#FFE6D8" stroke="#3B2542" stroke-width="3"/>
      <!-- Blush -->
      <ellipse cx="75" cy="108" rx="11" ry="6" fill="#FF5C8D" opacity="${kind === 'blush' ? 0.6 : 0.35}"/>
      <ellipse cx="145" cy="108" rx="11" ry="6" fill="#FF5C8D" opacity="${kind === 'blush' ? 0.6 : 0.35}"/>
      ${faceEye}
      ${mouth}
      <!-- Bangs -->
      <path d="M58 84 C62 44 84 30 110 30 C136 30 158 44 162 84 C148 74 136 74 128 84 C120 71 100 71 92 84 C84 74 72 74 58 84 Z" fill="#1F1D3D"/>
      <path d="M76 54 Q110 44 144 54" fill="none" stroke="#6864A8" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
      ${sakuraHairClip(74, 67, 0.95)}
      ${hands}
      ${propSvg}
    </svg>
  `);
}

function buildStandingSvg() {
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480" width="320" height="480">
      <defs>
        <linearGradient id="stHair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#28254A"/>
          <stop offset="100%" stop-color="#141328"/>
        </linearGradient>
      </defs>
      <!-- Sakura aura petals -->
      <ellipse cx="160" cy="454" rx="76" ry="14" fill="#282A57" opacity="0.14"/>
      <g fill="#FF9EC0" opacity="0.65">
        <ellipse cx="52" cy="130" rx="8" ry="4" transform="rotate(-25 52 130)"/>
        <ellipse cx="272" cy="176" rx="9" ry="4.5" transform="rotate(32 272 176)"/>
        <ellipse cx="64" cy="312" rx="7" ry="3.5" transform="rotate(20 64 312)"/>
        <ellipse cx="258" cy="340" rx="8" ry="4" transform="rotate(-30 258 340)"/>
      </g>
      <!-- Back flowing black hair -->
      <path d="M98 110 C84 176 78 248 92 296 L228 296 C242 248 236 176 222 110 C216 54 190 32 160 32 C130 32 104 54 98 110 Z" fill="url(#stHair)"/>
      <!-- Legs & white knee-high socks -->
      <rect x="132" y="330" width="22" height="114" rx="10" fill="#FFE6D8"/>
      <rect x="166" y="330" width="22" height="114" rx="10" fill="#FFE6D8"/>
      <rect x="131" y="376" width="24" height="68" rx="6" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
      <rect x="165" y="376" width="24" height="68" rx="6" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
      <ellipse cx="143" cy="447" rx="15" ry="9" fill="#6B3E2E"/>
      <ellipse cx="177" cy="447" rx="15" ry="9" fill="#6B3E2E"/>
      <!-- Pleated navy skirt -->
      <path d="M118 264 L202 264 L222 344 L98 344 Z" fill="#252B5C" stroke="#181C40" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M134 266 L126 344 M152 266 L148 344 M168 266 L172 344 M186 266 L194 344" stroke="#1A1E46" stroke-width="2"/>
      <!-- Sailor top & sleeves -->
      <path d="M116 176 C126 168 194 168 204 176 L216 266 L104 266 Z" fill="#252B5C"/>
      <path d="M118 178 L88 236 L108 246 L126 206 Z" fill="#252B5C"/>
      <path d="M202 178 L232 236 L212 246 L194 206 Z" fill="#252B5C"/>
      <circle cx="98" cy="242" r="11" fill="#FFE6D8"/>
      <circle cx="222" cy="242" r="11" fill="#FFE6D8"/>
      <!-- Crisp white collar & pink bow -->
      <path d="M124 176 L160 218 L196 176 L204 192 L160 232 L116 192 Z" fill="#FFFFFF"/>
      <path d="M160 214 L144 206 L147 222 Z M160 214 L176 206 L173 222 Z" fill="#FF5C8D"/>
      <path d="M156 218 L150 242 M164 218 L170 242" stroke="#FF5C8D" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="160" cy="215" r="5" fill="#FF8BB3"/>
      <!-- Neck & Face -->
      <rect x="150" y="154" width="20" height="26" rx="8" fill="#FAD2BE"/>
      <path d="M116 102 C116 66 134 52 160 52 C186 52 204 66 204 102 C204 136 184 162 160 163 C136 162 116 136 116 102 Z" fill="#FFE6D8"/>
      <!-- Blush & sparkling eyes -->
      <ellipse cx="132" cy="134" rx="11" ry="5" fill="#FF6B98" opacity="0.38"/>
      <ellipse cx="188" cy="134" rx="11" ry="5" fill="#FF6B98" opacity="0.38"/>
      <ellipse cx="141" cy="116" rx="10" ry="11" fill="#FFF"/>
      <ellipse cx="141" cy="117" rx="7" ry="8.5" fill="#D94B7A"/>
      <circle cx="141" cy="117" r="3.4" fill="#251636"/><circle cx="138" cy="113" r="2.8" fill="#FFF"/>
      <ellipse cx="179" cy="116" rx="10" ry="11" fill="#FFF"/>
      <ellipse cx="179" cy="117" rx="7" ry="8.5" fill="#D94B7A"/>
      <circle cx="179" cy="117" r="3.4" fill="#251636"/><circle cx="176" cy="113" r="2.8" fill="#FFF"/>
      <path d="M130 110 Q141 103 151 110 M169 110 Q179 103 190 110" fill="none" stroke="#1E1B3A" stroke-width="3" stroke-linecap="round"/>
      <path d="M151 140 Q160 148 169 140" fill="none" stroke="#A63F5D" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Bangs & Sakura clip -->
      <path d="M108 96 C112 52 134 38 160 38 C186 38 208 52 212 96 C200 88 190 92 184 99 C178 85 168 85 160 99 C152 85 142 85 136 99 C130 92 120 88 108 96 Z" fill="url(#stHair)"/>
      <path d="M126 66 Q160 56 194 66" fill="none" stroke="#6864A8" stroke-width="4.5" stroke-linecap="round" opacity="0.5"/>
      ${sakuraHairClip(128, 79, 0.9)}
    </svg>
  `);
}

function buildRivalBlondeSvg() {
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 260" width="220" height="260">
      <!-- Flashy manga sparkles -->
      <path d="M26 42 L30 52 L40 56 L30 60 L26 70 L22 60 L12 56 L22 52 Z" fill="#FDE047"/>
      <path d="M192 26 L195 34 L203 37 L195 40 L192 48 L189 40 L181 37 L189 34 Z" fill="#FDE047"/>
      <!-- Open white flashy blazer -->
      <path d="M36 260 C42 204 72 184 110 184 C148 184 178 204 184 260 Z" fill="#FFFFFF" stroke="#334155" stroke-width="3"/>
      <path d="M90 186 L110 250 L130 186 Z" fill="#FF4D88"/>
      <!-- Spiky golden hair -->
      <path d="M46 106 L34 62 L66 72 L78 24 L108 52 L134 18 L148 58 L186 42 L172 86 L192 108 L168 128 L52 128 Z" fill="#FACC15" stroke="#B45309" stroke-width="3" stroke-linejoin="round"/>
      <!-- Face -->
      <path d="M68 104 C68 74 86 62 110 62 C134 62 152 74 152 104 C152 142 134 168 110 170 C86 168 68 142 68 104 Z" fill="#FFE2C8" stroke="#334155" stroke-width="2.6"/>
      <!-- Front golden bangs -->
      <path d="M62 102 L82 68 L98 94 L124 64 L138 96 L158 76 L152 108 L130 96 L108 108 L86 92 Z" fill="#FDE047" stroke="#B45309" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Lowered pink sunglasses -->
      <rect x="70" y="106" width="36" height="19" rx="5" fill="#EC4899" fill-opacity="0.88" stroke="#1E293B" stroke-width="2.6"/>
      <rect x="114" y="106" width="36" height="19" rx="5" fill="#EC4899" fill-opacity="0.88" stroke="#1E293B" stroke-width="2.6"/>
      <line x1="106" y1="114" x2="114" y2="114" stroke="#1E293B" stroke-width="3"/>
      <line x1="76" y1="112" x2="88" y2="120" stroke="#FFFFFF" stroke-width="2.2" opacity="0.8"/>
      <line x1="120" y1="112" x2="132" y2="120" stroke="#FFFFFF" stroke-width="2.2" opacity="0.8"/>
      <!-- Smug grin + red rose in mouth -->
      <path d="M96 144 Q112 154 128 142" fill="none" stroke="#7C2D12" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M118 146 L168 164" stroke="#15803D" stroke-width="4" stroke-linecap="round"/>
      <circle cx="172" cy="166" r="10" fill="#E11D48" stroke="#881337" stroke-width="2"/>
      <circle cx="174" cy="164" r="4" fill="#FB7185"/>
    </svg>
  `);
}

// Build fallback SVG cache once
const FALLBACK_ART = {
  'expr-happy':   buildHeroineExpressionSvg('happy'),
  'expr-blush':   buildHeroineExpressionSvg('blush'),
  'expr-pout':    buildHeroineExpressionSvg('pout'),
  'expr-panic':   buildHeroineExpressionSvg('panic'),
  'expr-cry':     buildHeroineExpressionSvg('cry'),
  'expr-shock':   buildHeroineExpressionSvg('shock'),
  'expr-smug':    buildHeroineExpressionSvg('smug'),
  'expr-love':    buildHeroineExpressionSvg('love'),
  'chibi-welcome': buildChibiSvg('welcome'),
  'chibi-cheer':   buildChibiSvg('cheer'),
  'chibi-panic':   buildChibiSvg('panic'),
  'chibi-blush':   buildChibiSvg('blush'),
  'standing':      buildStandingSvg(),
  'rival-blonde':  buildRivalBlondeSvg()
};

export const EXPRESSION_META = {
  happy: { key: 'expr-happy', tag: '温柔微笑' },
  blush: { key: 'expr-blush', tag: '脸红蒸汽' },
  pout:  { key: 'expr-pout',  tag: '傲娇鼓嘴' },
  panic: { key: 'expr-panic', tag: '危机警报!' },
  cry:   { key: 'expr-cry',   tag: '败犬胃痛' },
  shock: { key: 'expr-shock', tag: '瞳孔地震' },
  smug:  { key: 'expr-smug',  tag: '得意嘴硬' },
  love:  { key: 'expr-love',  tag: '纯爱必胜♥' }
};

export function hasCustomArt(key) {
  return Boolean(CUSTOM_ART && CUSTOM_ART[key]);
}

export function getArtSrc(key) {
  if (CUSTOM_ART && CUSTOM_ART[key]) {
    return `./assets/art/${CUSTOM_ART[key]}`;
  }
  return FALLBACK_ART[key] || FALLBACK_ART['expr-happy'];
}

export function getBgUrl(key) {
  if (CUSTOM_ART && CUSTOM_ART[key]) {
    return `./assets/art/${CUSTOM_ART[key]}`;
  }
  return null;
}

export function preloadAllArt() {
  Object.keys(FALLBACK_ART).forEach((key) => {
    if (CUSTOM_ART && CUSTOM_ART[key]) {
      const img = new Image();
      img.src = `./assets/art/${CUSTOM_ART[key]}`;
    }
  });
}

export function loadImageAsset(key) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (FALLBACK_ART[key]) {
        const fb = new Image();
        fb.onload = () => resolve(fb);
        fb.onerror = () => resolve(null);
        fb.src = FALLBACK_ART[key];
      } else {
        resolve(null);
      }
    };
    img.src = getArtSrc(key);
  });
}
