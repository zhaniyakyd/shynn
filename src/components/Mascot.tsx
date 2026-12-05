import { useState } from 'react'

export type Pose = 'welcome' | 'thinking' | 'explaining'

/**
 * SHYŃ snow leopard.
 * Drop a rendered 3D image at public/mascot/<pose>.png and it replaces the vector version automatically.
 */
export default function Mascot({ pose = 'welcome', className = '' }: { pose?: Pose; className?: string }) {
  const [mode, setMode] = useState<'probe' | 'img' | 'vector'>('probe')
  return (
    <>
      {mode !== 'vector' && (
        <img
          src={`./mascot/${pose}.png`}
          alt="SHYŃ барысы"
          className={className}
          style={mode === 'img' ? undefined : { display: 'none' }}
          onLoad={() => setMode('img')}
          onError={() => setMode('vector')}
        />
      )}
      {mode !== 'img' && <VectorMascot pose={pose} className={className} />}
    </>
  )
}

function VectorMascot({ pose, className }: { pose: Pose; className: string }) {
  const id = `m-${pose}`
  return (
    <svg
      viewBox="0 0 300 340"
      className={className}
      role="img"
      aria-label="SHYŃ барысы"
    >
      <defs>
        <radialGradient id={`${id}-fur`} cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#eef0f7" />
          <stop offset="100%" stopColor="#cfd3e3" />
        </radialGradient>
        <linearGradient id={`${id}-hoodie`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5228d6" />
        </linearGradient>
        <radialGradient id={`${id}-iris`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#7ee8fa" />
          <stop offset="60%" stopColor="#1fb6d9" />
          <stop offset="100%" stopColor="#0e6f8f" />
        </radialGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#070a1f" floodOpacity="0.25" />
        </filter>
      </defs>

      <g filter={`url(#${id}-shadow)`}>
        {/* tail */}
        <path d="M215 300 C 290 300, 300 230, 262 205 C 248 196, 238 212, 250 222 C 272 240, 262 280, 212 282 Z" fill={`url(#${id}-fur)`} />
        <path d="M262 205 C 248 196, 238 212, 250 222 C 255 226, 259 232, 261 238 C 270 228, 272 214, 262 205 Z" fill="#2a2d45" />
        <circle cx="268" cy="262" r="5" fill="#3a3d58" />
        <circle cx="250" cy="285" r="4" fill="#3a3d58" />

        {/* body / hoodie */}
        <path d="M78 330 C 70 260, 92 205, 150 200 C 208 205, 230 260, 222 330 Z" fill={`url(#${id}-hoodie)`} />
        {/* hood behind neck */}
        <path d="M98 214 C 120 196, 180 196, 202 214 C 186 230, 114 230, 98 214 Z" fill="#4b22c0" />
        {/* strings */}
        <path d="M136 224 L 132 262" stroke="#c6f432" strokeWidth="4" strokeLinecap="round" />
        <path d="M164 224 L 168 262" stroke="#c6f432" strokeWidth="4" strokeLinecap="round" />
        <circle cx="132" cy="265" r="4" fill="#c6f432" />
        <circle cx="168" cy="265" r="4" fill="#c6f432" />
        {/* chest logo: peak */}
        <g transform="translate(150 292)">
          <circle r="17" fill="#0d1233" />
          <path d="M-10 6 L -2 -7 L 2 -1 L 5 -5 L 11 6 Z" fill="#c6f432" />
          <path d="M-2 -7 L 1 -2 L -1 -1 L -4 -3 Z" fill="#fff" />
        </g>
        {/* pocket line */}
        <path d="M108 318 C 130 308, 170 308, 192 318" stroke="#3f1aa8" strokeWidth="3" fill="none" strokeLinecap="round" />

        {/* arms by pose */}
        {pose === 'welcome' && (
          <>
            <path d="M88 250 C 70 270, 72 300, 92 306" stroke={`url(#${id}-hoodie)`} strokeWidth="26" strokeLinecap="round" fill="none" />
            <circle cx="96" cy="306" r="14" fill={`url(#${id}-fur)`} />
            <path d="M212 245 C 240 225, 250 190, 246 165" stroke={`url(#${id}-hoodie)`} strokeWidth="26" strokeLinecap="round" fill="none" />
            <g transform="translate(246 150) rotate(-12)">
              <ellipse rx="17" ry="20" fill={`url(#${id}-fur)`} />
              <ellipse cy="4" rx="8" ry="7" fill="#f4a7b9" />
              <circle cx="-9" cy="-9" r="3.5" fill="#f4a7b9" />
              <circle cx="0" cy="-12" r="3.5" fill="#f4a7b9" />
              <circle cx="9" cy="-9" r="3.5" fill="#f4a7b9" />
            </g>
          </>
        )}
        {pose === 'thinking' && (
          <>
            <path d="M88 250 C 70 270, 72 300, 92 306" stroke={`url(#${id}-hoodie)`} strokeWidth="26" strokeLinecap="round" fill="none" />
            <circle cx="96" cy="306" r="14" fill={`url(#${id}-fur)`} />
            <path d="M212 250 C 228 238, 214 212, 186 200" stroke={`url(#${id}-hoodie)`} strokeWidth="26" strokeLinecap="round" fill="none" />
            <ellipse cx="180" cy="192" rx="15" ry="13" fill={`url(#${id}-fur)`} />
          </>
        )}
        {pose === 'explaining' && (
          <>
            <path d="M88 250 C 70 262, 66 286, 84 296" stroke={`url(#${id}-hoodie)`} strokeWidth="26" strokeLinecap="round" fill="none" />
            {/* tablet */}
            <g transform="translate(60 262) rotate(-10)">
              <rect width="50" height="64" rx="8" fill="#0d1233" />
              <rect x="5" y="6" width="40" height="50" rx="4" fill="#c6f432" />
              <path d="M12 18 H 38 M12 28 H 34 M12 38 H 30" stroke="#0d1233" strokeWidth="3" strokeLinecap="round" />
            </g>
            <circle cx="88" cy="298" r="13" fill={`url(#${id}-fur)`} />
            <path d="M212 248 C 238 240, 256 222, 266 208" stroke={`url(#${id}-hoodie)`} strokeWidth="26" strokeLinecap="round" fill="none" />
            <ellipse cx="270" cy="200" rx="14" ry="13" fill={`url(#${id}-fur)`} />
            <path d="M276 190 L 290 176" stroke="#eef0f7" strokeWidth="8" strokeLinecap="round" />
          </>
        )}

        {/* ears */}
        <g>
          <path d="M80 92 C 66 50, 96 36, 118 64 Z" fill={`url(#${id}-fur)`} />
          <path d="M84 84 C 78 58, 96 52, 110 66 Z" fill="#2a2d45" />
          <path d="M90 80 C 88 64, 98 62, 106 70 Z" fill="#f4a7b9" />
          <path d="M220 92 C 234 50, 204 36, 182 64 Z" fill={`url(#${id}-fur)`} />
          <path d="M216 84 C 222 58, 204 52, 190 66 Z" fill="#2a2d45" />
          <path d="M210 80 C 212 64, 202 62, 194 70 Z" fill="#f4a7b9" />
        </g>

        {/* head */}
        <path d="M150 50 C 222 50, 246 98, 240 140 C 234 186, 196 210, 150 210 C 104 210, 66 186, 60 140 C 54 98, 78 50, 150 50 Z" fill={`url(#${id}-fur)`} />
        {/* cheek fluff */}
        <path d="M64 150 L 52 158 L 68 162 L 58 172 L 76 170" fill={`url(#${id}-fur)`} />
        <path d="M236 150 L 248 158 L 232 162 L 242 172 L 224 170" fill={`url(#${id}-fur)`} />

        {/* spots */}
        <g fill="#3a3d58">
          <circle cx="132" cy="72" r="5" />
          <circle cx="150" cy="64" r="4" />
          <circle cx="168" cy="72" r="5" />
          <circle cx="141" cy="86" r="3" />
          <circle cx="160" cy="86" r="3" />
          <circle cx="86" cy="122" r="4" />
          <circle cx="78" cy="140" r="3" />
          <circle cx="214" cy="122" r="4" />
          <circle cx="222" cy="140" r="3" />
        </g>
        <g fill="none" stroke="#3a3d58" strokeWidth="3">
          <path d="M100 96 a7 7 0 1 1 6 10" />
          <path d="M200 96 a7 7 0 1 0 -6 10" />
        </g>

        {/* muzzle */}
        <ellipse cx="150" cy="165" rx="40" ry="28" fill="#ffffff" />

        {/* eyes */}
        {pose === 'thinking' ? (
          <>
            <EyeOpen id={id} cx={112} cy={130} look={[-4, -5]} />
            <EyeOpen id={id} cx={188} cy={130} look={[-4, -5]} />
          </>
        ) : (
          <>
            <EyeOpen id={id} cx={112} cy={130} look={[0, 0]} />
            <EyeOpen id={id} cx={188} cy={130} look={[0, 0]} />
          </>
        )}
        {/* brows */}
        <path d={pose === 'thinking' ? 'M92 102 C 104 96, 120 98, 128 106' : 'M94 104 C 104 98, 120 98, 128 104'} stroke="#2a2d45" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d={pose === 'thinking' ? 'M172 100 C 182 92, 198 94, 208 100' : 'M172 104 C 180 98, 196 98, 206 104'} stroke="#2a2d45" strokeWidth="5" strokeLinecap="round" fill="none" />

        {/* nose & mouth */}
        <path d="M138 152 C 138 146, 162 146, 162 152 C 162 160, 154 166, 150 166 C 146 166, 138 160, 138 152 Z" fill="#e8798f" />
        <path d="M150 166 L 150 172" stroke="#2a2d45" strokeWidth="3" strokeLinecap="round" />
        {pose === 'thinking' ? (
          <path d="M138 180 C 146 176, 156 178, 162 182" stroke="#2a2d45" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <path d="M130 174 C 136 192, 164 192, 170 174 C 160 180, 140 180, 130 174 Z" fill="#7a2a45" />
            <path d="M140 184 C 146 188, 154 188, 160 184 C 156 190, 144 190, 140 184 Z" fill="#f08aa0" />
          </>
        )}

        {/* whiskers */}
        <g stroke="#9aa0b8" strokeWidth="1.6" strokeLinecap="round">
          <path d="M112 162 L 76 156" />
          <path d="M112 168 L 78 172" />
          <path d="M188 162 L 224 156" />
          <path d="M188 168 L 222 172" />
        </g>
      </g>

      {pose === 'thinking' && (
        <g fill="#c6f432">
          <circle cx="232" cy="58" r="6" />
          <circle cx="248" cy="40" r="9" />
          <circle cx="272" cy="18" r="13" />
        </g>
      )}
    </svg>
  )
}

function EyeOpen({ id, cx, cy, look }: { id: string; cx: number; cy: number; look: [number, number] }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx="20" ry="22" fill="#ffffff" stroke="#2a2d45" strokeWidth="2.5" />
      <circle cx={cx + look[0]} cy={cy + 2 + look[1]} r="14" fill={`url(#${id}-iris)`} />
      <circle cx={cx + look[0]} cy={cy + 3 + look[1]} r="7.5" fill="#0d1233" />
      <circle cx={cx + look[0] - 5} cy={cy - 4 + look[1]} r="4.5" fill="#ffffff" />
      <circle cx={cx + look[0] + 5} cy={cy + 8 + look[1]} r="2" fill="#ffffff" opacity="0.8" />
    </g>
  )
}
