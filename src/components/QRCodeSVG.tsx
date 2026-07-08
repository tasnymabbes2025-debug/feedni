import React from "react";

interface QRCodeSVGProps {
  className?: string;
  size?: number;
}

export const QRCodeSVG: React.FC<QRCodeSVGProps> = ({ className = "", size = 200 }) => {
  return (
    <div className={`flex flex-col items-center bg-white p-5 rounded-2xl border border-feedni-lavender shadow-md ${className}`}>
      {/* Container simulating the main card */}
      <svg
        width={size}
        height={size * 1.3}
        viewBox="0 0 300 390"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="max-w-full"
      >
        {/* White Rounded Card Background */}
        <rect width="300" height="390" rx="24" fill="#FFFFFF" />
        <rect x="2" y="2" width="296" height="386" rx="22" stroke="#E2E8F0" strokeWidth="2" />

        {/* QR Code Outer Boundary (Standard Square) */}
        <rect x="20" y="20" width="260" height="260" rx="16" fill="#FFFFFF" />
        <rect x="20" y="20" width="260" height="260" rx="16" stroke="#000000" strokeWidth="6" />

        {/* Finder Squares - Top Left */}
        <rect x="45" y="45" width="55" height="55" rx="6" fill="#FFFFFF" />
        <rect x="45" y="45" width="55" height="55" rx="6" stroke="#000000" strokeWidth="12" />
        <rect x="61" y="61" width="23" height="23" rx="2" fill="#000000" />

        {/* Finder Squares - Top Right */}
        <rect x="200" y="45" width="55" height="55" rx="6" fill="#FFFFFF" />
        <rect x="200" y="45" width="55" height="55" rx="6" stroke="#000000" strokeWidth="12" />
        <rect x="216" y="61" width="23" height="23" rx="2" fill="#000000" />

        {/* Finder Squares - Bottom Left */}
        <rect x="45" y="200" width="55" height="55" rx="6" fill="#FFFFFF" />
        <rect x="45" y="200" width="55" height="55" rx="6" stroke="#000000" strokeWidth="12" />
        <rect x="61" y="216" width="23" height="23" rx="2" fill="#000000" />

        {/* Simulated Violet QR Code Grid Elements (Modern dots) */}
        {/* Let's draw several path blocks to simulate the violet QR patterns */}
        <path
          d="M 110,45 H 180 M 110,60 H 135 M 150,60 H 180 M 110,75 H 125 M 135,75 H 160 M 170,75 H 180 M 110,90 H 150 M 165,90 H 180
             M 45,110 H 90 M 105,110 H 160 M 175,110 H 215 M 230,110 H 255
             M 45,125 H 70 M 85,125 H 120 M 140,125 H 195 M 210,125 H 255
             M 45,140 H 105 M 120,140 H 150 M 165,140 H 230 M 245,140 H 255
             M 45,155 H 85 M 100,155 H 135 M 150,155 H 210 M 225,155 H 255
             M 110,170 H 145 M 160,170 H 185 M 200,170 H 255
             M 110,185 H 125 M 140,185 H 175 M 190,185 H 220 M 235,185 H 255
             M 110,200 H 160 M 175,200 H 195 M 210,200 H 240
             M 110,215 H 135 M 150,215 H 180 M 195,215 H 255
             M 110,230 H 145 M 165,230 H 200 M 215,230 H 255
             M 110,245 H 125 M 140,245 H 185 M 200,245 H 255"
          stroke="#7B6FD6"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="12 8"
        />

        {/* Small alignment block in bottom right */}
        <rect x="210" y="210" width="25" height="25" rx="3" fill="#FFFFFF" stroke="#7B6FD6" strokeWidth="6" />
        <rect x="220" y="220" width="5" height="5" rx="1" fill="#7B6FD6" />

        {/* Center label box [SCAN ME] with focus brackets */}
        <rect x="110" y="110" width="80" height="80" rx="10" fill="#FFFFFF" />
        <path d="M 115,122 L 115,115 L 122,115 M 178,115 L 185,115 L 185,122 M 185,178 L 185,185 L 178,185 M 122,185 L 115,185 L 115,178" stroke="#000000" strokeWidth="4" fill="none" />
        <text x="150" y="138" fontFamily="sans-serif" fontWeight="bold" fontSize="15" fill="#000000" textAnchor="middle">SCAN</text>
        <text x="150" y="172" fontFamily="sans-serif" fontWeight="900" fontSize="30" fill="#000000" textAnchor="middle">ME</text>

        {/* Bottom Banner [SCAN ME] black background with white text and target icons */}
        <rect x="15" y="295" width="270" height="80" rx="40" fill="#000000" />
        
        {/* Left circular camera icon */}
        <circle cx="55" cy="335" r="28" fill="#FFFFFF" />
        {/* Camera outer box */}
        <rect x="42" y="324" width="26" height="22" rx="4" fill="none" stroke="#000000" strokeWidth="3" />
        <circle cx="55" cy="335" r="5" fill="none" stroke="#000000" strokeWidth="3" />
        <circle cx="61" cy="328" r="1.5" fill="#000000" />
        <path d="M 49,324 L 51,320 L 59,320 L 61,324 Z" fill="#000000" />

        {/* SCAN ME Big Text */}
        <text
          x="175"
          y="344"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="800"
          fontSize="29"
          fill="#FFFFFF"
          textAnchor="middle"
          letterSpacing="1"
        >
          SCAN ME
        </text>
      </svg>
      <span className="text-xs text-slate-400 font-mono mt-2 select-none">Scanner pour mobile</span>
    </div>
  );
};
