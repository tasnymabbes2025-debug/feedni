import React from "react";

interface FeedniLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export const FeedniLogo: React.FC<FeedniLogoProps> = ({ className = "", size = "md" }) => {
  // Size mapping
  const dimensions = {
    sm: "h-8 w-auto",
    md: "h-14 w-auto",
    lg: "h-24 w-auto",
    xl: "h-40 w-auto",
  };

  return (
    <svg
      className={`${dimensions[size]} ${className}`}
      viewBox="0 0 500 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Feedni Logo"
    >
      {/* Background Rounded card in lavender */}
      {size !== "sm" && (
        <>
          <rect
            x="70"
            y="70"
            width="360"
            height="100"
            rx="20"
            fill="#EEEAFE"
            stroke="#7B6FD6"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            className="animate-pulse"
            style={{ animationDuration: "3s" }}
          />
          <rect
            x="76"
            y="76"
            width="348"
            height="88"
            rx="14"
            fill="#FFFFFF"
            opacity="0.9"
          />
        </>
      )}

      {/* Floating Book Left - Green Pastel */}
      <g className="animate-bounce" style={{ animationDuration: "4s", transform: "translate(10px, 5px)" }}>
        <path
          d="M 68,74 C 74,70 82,78 88,72 L 105,82 C 99,88 91,80 85,84 Z"
          fill="#A8E6CF"
          stroke="#7B6FD6"
          strokeWidth="1.5"
        />
        <path
          d="M 85,84 C 91,80 99,88 105,82"
          fill="none"
          stroke="#7B6FD6"
          strokeWidth="1.5"
        />
        <line x1="68" y1="74" x2="85" y2="84" stroke="#7B6FD6" strokeWidth="1.5" />
        <line x1="88" y1="72" x2="105" y2="82" stroke="#7B6FD6" strokeWidth="1.5" />
      </g>

      {/* Floating Book Middle Top - Violet Open Book */}
      <g className="animate-bounce" style={{ animationDuration: "5s", transform: "translate(0px, -8px)" }}>
        {/* Left page */}
        <path
          d="M 195,85 C 175,98 160,80 150,88 L 175,115 C 185,108 200,122 215,110 Z"
          fill="#9A8FEB"
          stroke="#7B6FD6"
          strokeWidth="1.5"
        />
        {/* Right page */}
        <path
          d="M 215,110 C 230,122 245,108 255,115 L 280,88 C 270,80 255,98 235,85 Z"
          fill="#EEEAFE"
          stroke="#7B6FD6"
          strokeWidth="1.5"
        />
        {/* Spine */}
        <path d="M 215,110 L 215,82" stroke="#7B6FD6" strokeWidth="2" />
      </g>

      {/* Floating Book Bottom Right - Open Book */}
      <g className="animate-bounce" style={{ animationDuration: "6s", transform: "translate(15px, 15px)" }}>
        {/* Left page */}
        <path
          d="M 335,165 C 320,172 310,160 302,165 L 318,185 C 326,180 336,192 346,183 Z"
          fill="#FFF"
          stroke="#7B6FD6"
          strokeWidth="1.2"
        />
        {/* Right page */}
        <path
          d="M 346,183 C 356,192 366,180 374,185 L 390,165 C 382,160 372,172 357,165 Z"
          fill="#DED9FA"
          stroke="#7B6FD6"
          strokeWidth="1.2"
        />
        {/* Spine */}
        <path d="M 346,183 L 346,161" stroke="#7B6FD6" strokeWidth="1.5" />
      </g>

      {/* Idea Light Bulb above 'd_n' / middle */}
      <g className="animate-pulse" style={{ animationDuration: "2.5s" }}>
        {/* Glow Crescent (Pink/Lavender Arc) */}
        <path
          d="M 285,105 A 35,35 0 1,1 315,105"
          fill="none"
          stroke="#FFB5E8"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* Bulb Glass */}
        <path
          d="M 290,105 C 275,90 280,60 300,60 C 320,60 325,90 310,105 L 308,114 L 292,114 Z"
          fill="#A8E6CF"
          stroke="#7B6FD6"
          strokeWidth="2"
        />
        {/* Filament & Glow inside */}
        <circle cx="300" cy="85" r="10" fill="#FFFFFF" opacity="0.6" />
        <path d="M 296,90 L 300,80 L 304,90" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        
        {/* Screw Base & Cap */}
        <rect x="294" y="114" width="12" height="4" rx="1" fill="#DED9FA" stroke="#7B6FD6" strokeWidth="1.5" />
        <rect x="295" y="118" width="10" height="4" rx="1" fill="#9A8FEB" stroke="#7B6FD6" strokeWidth="1.5" />
        <path d="M 297,122 L 303,122" stroke="#7B6FD6" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Primary Brand Text "feed_ni" */}
      <text
        x="98"
        y="148"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="65"
        fill="#7B6FD6"
        letterSpacing="-3"
        className="select-none"
      >
        feed
      </text>

      {/* Underscore/Linker '_' */}
      <rect x="250" y="140" width="34" height="6" rx="3" fill="#7B6FD6" />

      <text
        x="292"
        y="148"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="65"
        fill="#7B6FD6"
        letterSpacing="-3"
        className="select-none"
      >
        ni
      </text>
    </svg>
  );
};
