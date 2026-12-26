import React from "react";

export default function BodyMap({ level, picked, onPick }) {
  const mp = (g, d) => <path key={g + d} d={d} className={"muscle " + level[g] + (picked === g ? " picked" : "")} onClick={() => onPick(g)} />;
  return (
    <svg viewBox="25 12 340 306" className="bodymap" role="img" aria-label="Front and back view of the body, coloured by how rested each muscle is">
        {/* Head / neck front */}
        <ellipse cx="90" cy="40" rx="18" ry="22" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <rect x="83" y="58" width="14" height="10" rx="3" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* Chest */}
        {mp("Chest", "M62,68 Q70,64 83,68 L83,96 Q74,100 62,96 Z")}
        {mp("Chest", "M97,68 Q110,64 118,68 L118,96 Q106,100 97,96 Z")}
        {/* Shoulders front */}
        {mp("Shoulders", "M54,66 Q62,60 62,68 L62,88 Q54,90 48,84 Q46,76 54,66 Z")}
        {mp("Shoulders", "M118,66 Q126,60 126,68 L132,84 Q126,90 118,88 L118,68 Z")}
        {/* Biceps front */}
        {mp("Biceps", "M46,88 Q54,90 56,100 L52,118 Q44,116 42,106 Z")}
        {mp("Biceps", "M124,88 Q132,84 138,98 Q138,108 134,118 L126,116 Z")}
        {/* Forearms / hands */}
        <rect x="38" y="118" width="16" height="40" rx="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <rect x="126" y="118" width="16" height="40" rx="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="46" cy="162" rx="9" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="134" cy="162" rx="9" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* Core */}
        {mp("Core", "M76,96 Q83,100 90,100 Q97,100 104,96 L106,148 Q97,152 83,152 Q70,152 74,148 Z")}
        <line x1="90" y1="100" x2="90" y2="148" stroke="#0D0D0D" strokeWidth="1.5" opacity="0.5" />
        <line x1="76" y1="112" x2="104" y2="112" stroke="#0D0D0D" strokeWidth="1" opacity="0.4" />
        <line x1="75" y1="124" x2="105" y2="124" stroke="#0D0D0D" strokeWidth="1" opacity="0.4" />
        <line x1="75" y1="136" x2="106" y2="136" stroke="#0D0D0D" strokeWidth="1" opacity="0.4" />
        {/* Legs quads */}
        {mp("Legs", "M74,152 Q83,156 90,154 L88,230 Q82,234 74,230 Z")}
        {mp("Legs", "M90,154 Q97,156 106,152 L106,230 Q98,234 92,230 Z")}
        <ellipse cx="81" cy="233" rx="10" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="99" cy="233" rx="10" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* Calves front */}
        {mp("Legs", "M72,240 Q81,236 81,240 L80,300 Q74,304 70,298 Z")}
        {mp("Legs", "M99,240 Q107,236 108,240 L110,298 Q106,304 100,300 Z")}
        <ellipse cx="75" cy="306" rx="12" ry="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="105" cy="306" rx="12" ry="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* ── BACK VIEW ── */}
        <ellipse cx="300" cy="40" rx="18" ry="22" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <rect x="293" y="58" width="14" height="10" rx="3" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* Back traps */}
        {mp("Back", "M272,68 Q286,62 300,64 Q314,62 328,68 L326,88 Q314,80 300,82 Q286,80 274,88 Z")}
        {/* Shoulders rear */}
        {mp("Shoulders", "M264,66 Q272,60 272,68 L274,88 Q264,90 258,84 Q256,76 264,66 Z")}
        {mp("Shoulders", "M328,66 Q336,60 336,68 L342,84 Q336,90 326,88 L326,68 Z")}
        {/* Back lats */}
        {mp("Back", "M274,88 Q286,80 300,82 Q314,80 326,88 L320,148 Q310,154 300,152 Q290,154 280,148 Z")}
        {/* Triceps */}
        {mp("Triceps", "M256,88 Q264,90 266,100 L262,118 Q254,116 252,106 Z")}
        {mp("Triceps", "M334,88 Q342,84 348,98 Q348,108 344,118 L336,116 Z")}
        <rect x="248" y="118" width="16" height="40" rx="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <rect x="336" y="118" width="16" height="40" rx="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="256" cy="162" rx="9" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="344" cy="162" rx="9" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* Glutes */}
        {mp("Legs", "M280,148 Q290,154 300,152 Q310,154 320,148 L320,178 Q310,186 300,184 Q290,186 280,178 Z")}
        {/* Hamstrings */}
        {mp("Legs", "M280,178 Q290,186 300,184 L298,230 Q291,234 283,230 Z")}
        {mp("Legs", "M300,184 Q310,186 320,178 L317,230 Q309,234 302,230 Z")}
        <ellipse cx="291" cy="233" rx="10" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="309" cy="233" rx="10" ry="7" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        {/* Calves back */}
        {mp("Legs", "M282,240 Q291,236 291,240 L290,300 Q284,304 280,298 Z")}
        {mp("Legs", "M309,240 Q317,236 318,240 L320,298 Q316,304 310,300 Z")}
        <ellipse cx="285" cy="306" rx="12" ry="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
        <ellipse cx="315" cy="306" rx="12" ry="6" fill="var(--raise)" stroke="var(--line)" strokeWidth="1" />
      </svg>
  );
}
