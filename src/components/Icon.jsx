import Svg, { Circle, Path, Rect } from "react-native-svg";

// Line icons from the Luxora design (24x24 grid, 1.6 stroke, round caps).
const SHAPES = { path: Path, circle: Circle, rect: Rect };

export const ICONS = {
  "bulb": [
    [
      "path",
      {
        "d": "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"
      }
    ]
  ],
  "fan": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "2"
      }
    ],
    [
      "path",
      {
        "d": "M12 10c0-4 1-7 4-7s2 5-2 7M14 12c4 0 7 1 7 4s-5 2-7-2M12 14c0 4-1 7-4 7s-2-5 2-7M10 12c-4 0-7-1-7-4s5-2 7 2"
      }
    ]
  ],
  "mic": [
    [
      "rect",
      {
        "x": "9",
        "y": "3",
        "width": "6",
        "height": "12",
        "rx": "3"
      }
    ],
    [
      "path",
      {
        "d": "M5 11a7 7 0 0 0 14 0M12 18v3"
      }
    ]
  ],
  "home": [
    [
      "path",
      {
        "d": "M4 11l8-7 8 7v9H4z"
      }
    ]
  ],
  "bolt": [
    [
      "path",
      {
        "d": "M13 2L5 14h6l-1 8 8-12h-6z"
      }
    ]
  ],
  "cog": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "3"
      }
    ],
    [
      "path",
      {
        "d": "M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"
      }
    ]
  ],
  "plus": [
    [
      "path",
      {
        "d": "M12 5v14M5 12h14"
      }
    ]
  ],
  "chip": [
    [
      "rect",
      {
        "x": "7",
        "y": "7",
        "width": "10",
        "height": "10",
        "rx": "2"
      }
    ],
    [
      "path",
      {
        "d": "M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"
      }
    ]
  ],
  "wifi": [
    [
      "path",
      {
        "d": "M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0M12 20h.01"
      }
    ]
  ],
  "snow": [
    [
      "path",
      {
        "d": "M3 7h18v6H3zM7 17l-1 3M12 17v3M17 17l1 3"
      }
    ]
  ],
  "back": [
    [
      "path",
      {
        "d": "M15 5l-7 7 7 7"
      }
    ]
  ],
  "check": [
    [
      "path",
      {
        "d": "M5 12l5 5 9-10"
      }
    ]
  ],
  "moon": [
    [
      "path",
      {
        "d": "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"
      }
    ]
  ],
  "sun": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"
      }
    ]
  ],
  "door": [
    [
      "path",
      {
        "d": "M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M4 21h16M14 12h.01"
      }
    ]
  ],
  "drop": [
    [
      "path",
      {
        "d": "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"
      }
    ]
  ],
  "alert": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "9"
      }
    ],
    [
      "path",
      {
        "d": "M12 8v5M12 16h.01"
      }
    ]
  ],
  "user": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "8",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M4 21a8 8 0 0 1 16 0"
      }
    ]
  ]
};

// `color` is a native SVG prop (NativeWind cannot style SVG strokes), so callers pass a hex value.
export default function Icon({ name, size = 22, color = "#f3ece4" }) {
  const shapes = ICONS[name] || [];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shapes.map(([tag, props], index) => {
        const Shape = SHAPES[tag];
        return <Shape key={index} {...props} />;
      })}
    </Svg>
  );
}
