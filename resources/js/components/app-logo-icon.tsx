import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <rect width="48" height="48" rx="12" fill="url(#ar-gradient)" />
            {/* Motherboard / Chip circuit trace lines */}
            <path
                d="M10 24H16M32 24H38M24 10V16M24 32V38"
                stroke="rgba(255,255,255,0.35)"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <circle cx="10" cy="24" r="2" fill="white" />
            <circle cx="38" cy="24" r="2" fill="white" />
            <circle cx="24" cy="10" r="2" fill="white" />
            <circle cx="24" cy="38" r="2" fill="white" />
            {/* Central Processor Core */}
            <rect
                x="15"
                y="15"
                width="18"
                height="18"
                rx="5"
                fill="white"
                fillOpacity="0.16"
                stroke="white"
                strokeWidth="2"
            />
            {/* Monogram A R */}
            <path
                d="M18.5 28.5L21.5 19.5H23L26 28.5M19.5 26.2H25"
                stroke="white"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M26.5 19.5H29.5C31 19.5 31.8 20.3 31.8 21.6C31.8 22.8 31 23.6 29.5 23.6H26.5V28.5M29.2 23.6L32 28.5"
                stroke="white"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <defs>
                <linearGradient id="ar-gradient" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#2563EB" />
                    <stop offset="0.5" stopColor="#1D4ED8" />
                    <stop offset="1" stopColor="#4338CA" />
                </linearGradient>
            </defs>
        </svg>
    );
}
