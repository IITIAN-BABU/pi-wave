import React, { useState } from 'react';
import { Package } from 'lucide-react';
import type { Product } from '../types';

interface ProductVisualProps {
  product: Product;
  variantHex?: string;
  filterClass?: string;
  className?: string;
  compact?: boolean;
}

function darkenHex(hex: string, factor = 0.78): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#1f2937';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function lightenHex(hex: string, factor = 1.24): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#e5e7eb';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor + 22)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor + 22)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor + 22)));
  return `rgb(${r}, ${g}, ${b})`;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  variantHex,
  filterClass = '',
  className = '',
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const primaryHex = variantHex ?? product.colors[0]?.hex ?? '#2B333D';
  const darkHex = darkenHex(primaryHex, 0.72);
  const lightHex = lightenHex(primaryHex, 1.12);
  const lightTone = isLightHex(primaryHex);
  const uid = product.id.replace(/[^a-z0-9]/gi, '');

  if (product.visualKind === 'photo' && product.imageUrl && !imgFailed) {
    return (
      <div className={`relative w-full h-full flex items-center justify-center bg-white overflow-hidden ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.shortTitle}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-contain transition-transform duration-300 ${filterClass}`}
        />
      </div>
    );
  }

  if (product.visualKind === 'photo' && imgFailed) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 p-4 ${className}`}>
        <Package size={compact ? 24 : 36} strokeWidth={1.5} />
        <span className="text-xs font-medium text-center leading-snug">{product.shortTitle}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#F8F9FA] via-white to-[#F2F4F5] ${className}`}
    >
      <svg
        viewBox="0 0 280 210"
        className={`w-full h-full object-contain transition-transform duration-300 ${filterClass}`}
        role="img"
        aria-label={product.shortTitle}
      >
        <defs>
          <radialGradient id={`shadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0F172A" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`body-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={lightHex} />
            <stop offset="52%" stopColor={primaryHex} />
            <stop offset="100%" stopColor={darkHex} />
          </linearGradient>
          <linearGradient id={`screen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D2B3F" />
            <stop offset="48%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#263B52" />
          </linearGradient>
          <linearGradient id={`metal-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E5E7EB" />
            <stop offset="50%" stopColor="#9CA3AF" />
            <stop offset="100%" stopColor="#6B7280" />
          </linearGradient>
        </defs>

        <ellipse cx="140" cy="180" rx="76" ry="12" fill={`url(#shadow-${uid})`} />

        {product.visualKind === 'earbuds' && (
          <g>
            {/* Charging case */}
            <rect x="78" y="88" width="124" height="84" rx="28" fill={`url(#body-${uid})`} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1.5" />
            <path d="M80 118 H200" stroke={lightTone ? '#CBD5E1' : '#000000'} strokeOpacity="0.28" strokeWidth="1.5" />
            <rect x="122" y="114" width="36" height="8" rx="4" fill={lightTone ? '#E2E8F0' : '#000000'} fillOpacity="0.25" />
            <circle cx="140" cy="138" r="2.6" fill="#22C55E" />
            {/* Left earbud */}
            <g transform="translate(88, 34) rotate(-14)">
              <rect x="10" y="26" width="12" height="46" rx="6" fill={`url(#body-${uid})`} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1.2" />
              <ellipse cx="18" cy="24" rx="16" ry="14" fill={`url(#body-${uid})`} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1.2" />
              <ellipse cx="29" cy="24" rx="6" ry="9" fill="#334155" />
            </g>
            {/* Right earbud */}
            <g transform="translate(154, 30) rotate(14)">
              <rect x="14" y="26" width="12" height="46" rx="6" fill={`url(#body-${uid})`} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1.2" />
              <ellipse cx="18" cy="24" rx="16" ry="14" fill={`url(#body-${uid})`} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1.2" />
              <ellipse cx="7" cy="24" rx="6" ry="9" fill="#334155" />
            </g>
          </g>
        )}

        {product.visualKind === 'smartwatch' && (
          <g>
            {/* Straps */}
            <path d="M114 20 H166 L172 68 H108 Z" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.2" />
            <path d="M108 142 H172 L166 184 H114 Z" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.2" />
            <path d="M118 32 H162 M116 44 H164 M115 56 H165 M116 156 H164 M118 168 H162" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.5" />
            {/* Titanium Case */}
            <rect x="96" y="56" width="88" height="98" rx="22" fill={`url(#metal-${uid})`} stroke="#6B7280" strokeWidth="1.5" />
            <rect x="184" y="84" width="8" height="22" rx="3" fill="#E07A22" />
            <rect x="184" y="114" width="6" height="16" rx="2" fill="#9CA3AF" />
            {/* Screen */}
            <rect x="103" y="63" width="74" height="84" rx="16" fill={`url(#screen-${uid})`} />
            <circle cx="140" cy="105" r="28" fill="none" stroke="#FF9900" strokeOpacity="0.28" strokeWidth="2.5" strokeDasharray="130 46" />
            <text x="140" y="99" textAnchor="middle" fill="#FFFFFF" fontSize="21" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">09:42</text>
            <text x="140" y="116" textAnchor="middle" fill="#FF9900" fontSize="9.5" fontWeight="600" letterSpacing="1">108 BPM</text>
            <text x="140" y="130" textAnchor="middle" fill="#94A3B8" fontSize="8">8,420 STEPS</text>
          </g>
        )}

        {product.visualKind === 'laptop' && (
          <g>
            {/* Lid */}
            <rect x="52" y="38" width="176" height="114" rx="8" fill={`url(#body-${uid})`} stroke="#64748B" strokeWidth="1.5" />
            <rect x="59" y="45" width="162" height="100" rx="4" fill={`url(#screen-${uid})`} />
            {/* Subtle wallpaper waves */}
            <path d="M59 124 C95 96, 145 140, 221 82 L221 145 L59 145 Z" fill="#FF9900" fillOpacity="0.22" />
            <path d="M59 134 C112 108, 160 112, 221 98 L221 145 L59 145 Z" fill="#38BDF8" fillOpacity="0.18" />
            <circle cx="140" cy="41.5" r="1.4" fill="#94A3B8" />
            {/* Base */}
            <path d="M36 152 H244 L254 166 Q254 172 246 172 H34 Q26 172 26 166 Z" fill={`url(#body-${uid})`} stroke="#64748B" strokeWidth="1.4" />
            <rect x="116" y="152" width="48" height="4" rx="2" fill="#0F172A" fillOpacity="0.22" />
            <line x1="60" y1="160" x2="220" y2="160" stroke="#0F172A" strokeOpacity="0.14" strokeWidth="1.2" />
          </g>
        )}

        {product.visualKind === 'speaker' && (
          <g>
            {/* Carry strap */}
            <path d="M196 86 C220 74, 228 114, 200 124" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
            {/* Cylinder body */}
            <rect x="64" y="68" width="144" height="96" rx="28" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.5" />
            {/* Woven mesh lines */}
            {Array.from({ length: 11 }).map((_, i) => (
              <line key={i} x1={76 + i * 11} y1="74" x2={76 + i * 11} y2="158" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1.5" />
            ))}
            {/* Passive side radiator */}
            <ellipse cx="70" cy="116" rx="10" ry="38" fill="#111827" stroke="#475569" strokeWidth="1.5" />
            <ellipse cx="202" cy="116" rx="10" ry="38" fill="#111827" stroke="#475569" strokeWidth="1.5" />
            {/* Top controls */}
            <circle cx="114" cy="116" r="14" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
            <path d="M114 109 V123 M107 116 H121" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
            <line x1="148" y1="116" x2="162" y2="116" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="136" cy="84" r="3" fill="#FF9900" />
          </g>
        )}

        {product.visualKind === 'keyboard' && (
          <g>
            {/* Outer chassis */}
            <rect x="36" y="60" width="208" height="98" rx="12" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.8" />
            <rect x="44" y="68" width="192" height="82" rx="7" fill="#0F172A" fillOpacity="0.32" />
            {/* Key rows */}
            {[0, 1, 2, 3, 4].map((row) => {
              const y = 73 + row * 15;
              const cols = row === 4 ? 8 : 13;
              return Array.from({ length: cols }).map((_, col) => {
                const isAccent = (row === 0 && col === 0) || (row === 2 && col === 12);
                const w = row === 4 && col === 3 ? 44 : row === 4 ? 17 : 12.2;
                const x =
                  row === 4
                    ? col < 3
                      ? 49 + col * 19
                      : col === 3
                      ? 106
                      : 152 + (col - 4) * 19
                    : 49 + col * 14.1;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={x}
                    y={y}
                    width={w}
                    height="12"
                    rx="2.2"
                    fill={isAccent ? '#FF9900' : lightTone ? '#FFFFFF' : '#E2E8F0'}
                    stroke="#0F172A"
                    strokeOpacity="0.2"
                    strokeWidth="0.6"
                  />
                );
              });
            })}
          </g>
        )}

        {product.visualKind === 'monitor' && (
          <g>
            {/* Stand */}
            <rect x="131" y="138" width="18" height="32" fill={`url(#metal-${uid})`} />
            <path d="M102 168 H178 L184 176 H96 Z" fill="#475569" />
            {/* Display bezel */}
            <rect x="42" y="34" width="196" height="110" rx="6" fill="#1F2937" stroke="#0F172A" strokeWidth="2" />
            <rect x="47" y="39" width="186" height="96" rx="2" fill={`url(#screen-${uid})`} />
            {/* Crisp UI studio art on monitor */}
            <rect x="58" y="50" width="90" height="72" rx="4" fill="#1E3A5F" />
            <circle cx="102" cy="84" r="22" fill="#FF9900" fillOpacity="0.82" />
            <path d="M58 112 L92 78 L122 104 L148 82 L148 122 L58 122 Z" fill="#0F172A" fillOpacity="0.55" />
            <rect x="156" y="50" width="66" height="14" rx="2" fill="#334155" />
            <rect x="156" y="70" width="66" height="22" rx="2" fill="#334155" fillOpacity="0.7" />
            <rect x="156" y="98" width="66" height="24" rx="2" fill="#334155" fillOpacity="0.55" />
            <text x="140" y="141" textAnchor="middle" fill="#94A3B8" fontSize="6" fontWeight="700" letterSpacing="1.2">VELOCE 4K</text>
          </g>
        )}

        {product.visualKind === 'mobile-mid' && (
          <g>
            {/* Rear phone */}
            <rect x="82" y="30" width="76" height="146" rx="14" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.5" />
            <rect x="92" y="42" width="30" height="44" rx="9" fill="#0F172A" fillOpacity="0.28" />
            <circle cx="107" cy="54" r="7.5" fill="#0F172A" stroke="#64748B" strokeWidth="1.6" />
            <circle cx="107" cy="54" r="3" fill="#38BDF8" fillOpacity="0.6" />
            <circle cx="107" cy="74" r="7.5" fill="#0F172A" stroke="#64748B" strokeWidth="1.6" />
            <circle cx="107" cy="74" r="2.8" fill="#64748B" />
            {/* Front phone */}
            <rect x="132" y="36" width="72" height="142" rx="13" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
            <rect x="136" y="40" width="64" height="134" rx="10" fill={`url(#screen-${uid})`} />
            <path d="M136 122 Q168 78 200 112 L200 174 L136 174 Z" fill="#FF9900" fillOpacity="0.3" />
            <circle cx="168" cy="48" r="2" fill="#000000" />
          </g>
        )}

        {product.visualKind === 'tablet' && (
          <g>
            <rect x="46" y="38" width="188" height="134" rx="12" fill={`url(#body-${uid})`} stroke="#475569" strokeWidth="1.8" />
            <rect x="53" y="45" width="174" height="120" rx="7" fill={`url(#screen-${uid})`} />
            <path d="M53 130 C95 75, 165 135, 227 72 L227 165 L53 165 Z" fill="#38BDF8" fillOpacity="0.28" />
            <path d="M53 145 C105 110, 175 115, 227 104 L227 165 L53 165 Z" fill="#FF9900" fillOpacity="0.24" />
            {/* Stylus */}
            <rect x="74" y="24" width="132" height="7" rx="3.5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
            <polygon points="74,24 64,27.5 74,31" fill="#475569" />
          </g>
        )}

        {product.visualKind === 'shirt' && (
          <g>
            {/* Linen Shirt Silhouette */}
            <path
              d="M108 38 L78 52 L54 116 L76 126 L92 84 L92 172 H188 V84 L204 126 L226 116 L202 52 L172 38 Q140 54 108 38 Z"
              fill={`url(#body-${uid})`}
              stroke={lightTone ? '#CBD5E1' : darkHex}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Collar */}
            <path d="M108 38 L140 60 L122 68 L102 44 Z" fill={lightTone ? '#FFFFFF' : lightHex} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1" />
            <path d="M172 38 L140 60 L158 68 L178 44 Z" fill={lightTone ? '#FFFFFF' : lightHex} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1" />
            {/* Placket & Buttons */}
            <line x1="140" y1="60" x2="140" y2="172" stroke={lightTone ? '#CBD5E1' : '#FFFFFF'} strokeOpacity={lightTone ? '1' : '0.28'} strokeWidth="1.5" />
            {[78, 98, 118, 138, 158].map((y) => (
              <circle key={y} cx="140" cy={y} r="2.2" fill={lightTone ? '#94A3B8' : '#E2E8F0'} />
            ))}
            {/* Pocket */}
            <path d="M156 84 H176 V102 Q166 108 156 102 Z" fill="none" stroke={lightTone ? '#CBD5E1' : '#FFFFFF'} strokeOpacity="0.45" strokeWidth="1.2" />
          </g>
        )}

        {product.visualKind === 'sneakers' && (
          <g transform="translate(0, 6)">
            {/* Back shoe */}
            <g transform="translate(-8, -10) scale(0.95)">
              <path d="M58 140 Q62 110 92 104 L118 76 Q130 96 168 106 Q204 114 218 134 L218 148 H58 Z" fill={darkHex} opacity="0.28" />
            </g>
            {/* Primary shoe upper */}
            <path
              d="M52 142 Q56 112 86 106 L112 72 Q128 96 166 104 Q212 112 224 134 L224 146 H52 Z"
              fill={`url(#body-${uid})`}
              stroke={lightTone ? '#CBD5E1' : darkHex}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Cupsole */}
            <path d="M50 144 H226 Q228 160 218 160 H58 Q48 160 50 144 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
            <line x1="56" y1="149" x2="220" y2="149" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 3" />
            {/* Collar & Laces */}
            <path d="M114 82 Q132 102 162 106" fill="none" stroke={lightTone ? '#94A3B8' : '#FFFFFF'} strokeOpacity="0.65" strokeWidth="1.8" />
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={124 + i * 10} y1={94 + i * 3} x2={132 + i * 10} y2={88 + i * 3} stroke={lightTone ? '#64748B' : '#F8FAFC'} strokeWidth="2.4" strokeLinecap="round" />
            ))}
            <circle cx="88" cy="126" r="1.4" fill="#64748B" />
            <circle cx="98" cy="126" r="1.4" fill="#64748B" />
          </g>
        )}

        {product.visualKind === 'backpack' && (
          <g>
            {/* Top carry loop */}
            <path d="M124 44 C124 24, 156 24, 156 44" fill="none" stroke="#8C5A32" strokeWidth="7" strokeLinecap="round" />
            {/* Main pack */}
            <rect x="82" y="42" width="116" height="132" rx="24" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.6" />
            {/* Front flap */}
            <path d="M84 68 Q140 84 196 68 V58 Q196 42 172 42 H108 Q84 42 84 58 Z" fill="#000000" fillOpacity="0.14" />
            {/* Leather straps */}
            <rect x="104" y="64" width="10" height="72" rx="3" fill="#8C5A32" />
            <rect x="166" y="64" width="10" height="72" rx="3" fill="#8C5A32" />
            <rect x="103" y="92" width="12" height="10" rx="2" fill="#D4AF37" />
            <rect x="165" y="92" width="12" height="10" rx="2" fill="#D4AF37" />
            {/* Front zip pocket */}
            <rect x="98" y="116" width="84" height="44" rx="10" fill="#000000" fillOpacity="0.18" stroke="#FFFFFF" strokeOpacity="0.14" />
            <rect x="128" y="128" width="24" height="10" rx="2" fill="#8C5A32" />
          </g>
        )}

        {product.visualKind === 'sunglasses' && (
          <g>
            {/* Arms subtle */}
            <line x1="42" y1="88" x2="72" y2="72" stroke={primaryHex} strokeWidth="4" strokeLinecap="round" />
            <line x1="238" y1="88" x2="208" y2="72" stroke={primaryHex} strokeWidth="4" strokeLinecap="round" />
            {/* Double bridge */}
            <path d="M124 88 H156 M126 100 Q140 92 154 100" stroke={primaryHex} strokeWidth="3.5" fill="none" strokeLinecap="round" />
            {/* Left aviator lens */}
            <path d="M46 92 Q46 84 88 84 Q128 84 128 102 Q128 142 90 144 Q48 146 46 106 Z" fill="#23332F" stroke={primaryHex} strokeWidth="4" />
            <path d="M62 96 L92 134" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="8" strokeLinecap="round" />
            {/* Right aviator lens */}
            <path d="M234 92 Q234 84 192 84 Q152 84 152 102 Q152 142 190 144 Q232 146 234 106 Z" fill="#23332F" stroke={primaryHex} strokeWidth="4" />
            <path d="M168 96 L198 134" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="8" strokeLinecap="round" />
          </g>
        )}

        {product.visualKind === 'air-purifier' && (
          <g>
            <rect x="92" y="28" width="96" height="148" rx="18" fill={`url(#body-${uid})`} stroke="#CBD5E1" strokeWidth="1.5" />
            {/* Top dark exhaust rim */}
            <ellipse cx="140" cy="36" rx="42" ry="7" fill="#1F2937" />
            {/* Display circle */}
            <circle cx="140" cy="68" r="17" fill="#111827" stroke="#374151" strokeWidth="2" />
            <text x="140" y="72" textAnchor="middle" fill="#34D399" fontSize="12" fontWeight="700">18</text>
            <text x="140" y="80" textAnchor="middle" fill="#94A3B8" fontSize="5">PM2.5</text>
            {/* 360 Intake perforations */}
            {[104, 114, 124, 134, 144, 154].map((y) => (
              <g key={y}>
                {[104, 116, 128, 140, 152, 164, 176].map((x) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#475569" fillOpacity="0.55" />
                ))}
              </g>
            ))}
          </g>
        )}

        {product.visualKind === 'skillet' && (
          <g>
            {/* Long handle */}
            <path d="M174 102 L248 64 L256 76 L180 116 Z" fill="#262626" stroke="#111111" strokeWidth="1.5" />
            <circle cx="242" cy="76" r="3.5" fill="#F8FAFC" />
            {/* Helper handle */}
            <path d="M62 110 C42 110, 42 134, 64 134" fill="none" stroke="#262626" strokeWidth="10" strokeLinecap="round" />
            {/* Cast iron pan body */}
            <ellipse cx="122" cy="126" rx="64" ry="42" fill="#171717" />
            <ellipse cx="122" cy="116" rx="64" ry="40" fill="#2E2E2E" stroke="#4B5563" strokeWidth="2.5" />
            <ellipse cx="122" cy="116" rx="54" ry="32" fill="#1F1F1F" stroke="#3F3F46" strokeWidth="1.2" />
            <path d="M84 104 Q120 92 154 104" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
        )}

        {product.visualKind === 'desk-lamp' && (
          <g>
            {/* Base */}
            <ellipse cx="140" cy="168" rx="42" ry="11" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.2" />
            <rect x="108" y="160" width="64" height="9" rx="4" fill={`url(#body-${uid})`} />
            {/* Arched stem */}
            <path d="M140 160 V58 C140 34, 178 34, 178 62 V78" fill="none" stroke={`url(#body-${uid})`} strokeWidth="7" strokeLinecap="round" />
            {/* Shade */}
            <path d="M158 76 H198 L206 100 H150 Z" fill={`url(#body-${uid})`} stroke={darkHex} strokeWidth="1.2" />
            {/* Warm glow cone */}
            <polygon points="152,100 204,100 226,168 130,168" fill="#FDE68A" fillOpacity="0.28" />
            <ellipse cx="178" cy="100" rx="11" ry="6" fill="#FEF08A" />
          </g>
        )}

        {product.visualKind === 'bedsheet' && (
          <g>
            {/* Soft folded cotton stack */}
            <rect x="58" y="122" width="164" height="36" rx="10" fill={darkHex} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1" />
            <rect x="64" y="92" width="152" height="38" rx="10" fill={`url(#body-${uid})`} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1" />
            <rect x="74" y="64" width="132" height="34" rx="10" fill={lightTone ? '#FFFFFF' : lightHex} stroke={lightTone ? '#CBD5E1' : darkHex} strokeWidth="1" />
            {/* Twill ribbon */}
            <rect x="134" y="62" width="12" height="98" fill="#B8954A" fillOpacity="0.85" />
            <circle cx="140" cy="64" r="6" fill="#B8954A" />
          </g>
        )}

        {product.visualKind === 'book' && product.bookMeta && (
          <g transform="translate(82, 24)">
            {/* Spine edge & page stack */}
            <rect x="4" y="4" width="116" height="156" rx="3" fill="#E5DFD3" stroke="#9CA3AF" strokeWidth="1" />
            {/* Cover */}
            <rect x="0" y="0" width="112" height="156" rx="3" fill={product.bookMeta.coverBg} stroke="#0F172A" strokeOpacity="0.2" strokeWidth="1.2" />
            {/* Spine crease */}
            <line x1="9" y1="0" x2="9" y2="156" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
            {/* Motif */}
            {product.bookMeta.motif === 'orbit' ? (
              <g transform="translate(60, 96)">
                <circle r="24" fill="none" stroke={product.bookMeta.accentColor} strokeWidth="1.8" strokeOpacity="0.85" />
                <ellipse rx="32" ry="11" transform="rotate(-22)" fill="none" stroke={product.bookMeta.textColor} strokeWidth="1.2" strokeOpacity="0.45" />
                <circle cx="18" cy="-14" r="4" fill={product.bookMeta.accentColor} />
              </g>
            ) : (
              <g transform="translate(18, 86)">
                <path d="M0 16 Q16 -6 32 16 T64 16 T84 16" fill="none" stroke={product.bookMeta.accentColor} strokeWidth="2.4" />
                <path d="M0 28 Q16 6 32 28 T64 28 T84 28" fill="none" stroke={product.bookMeta.textColor} strokeWidth="1.4" strokeOpacity="0.45" />
                <path d="M0 4 Q16 -14 32 4 T64 4 T84 4" fill="none" stroke={product.bookMeta.accentColor} strokeWidth="1.2" strokeOpacity="0.55" />
              </g>
            )}
            <text x="18" y="28" fill={product.bookMeta.accentColor} fontSize="7" fontWeight="700" letterSpacing="1.2">
              {product.brand.toUpperCase()}
            </text>
            <text x="18" y="46" fill={product.bookMeta.textColor} fontSize="11.5" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
              {product.shortTitle.slice(0, 18)}
            </text>
            <text x="18" y="60" fill={product.bookMeta.textColor} fontSize="11.5" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
              {product.shortTitle.slice(18)}
            </text>
            <text x="18" y="142" fill={product.bookMeta.textColor} fillOpacity="0.78" fontSize="7.5" fontWeight="600">
              {product.bookMeta.author}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
