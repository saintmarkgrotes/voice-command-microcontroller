import { Text as RNText } from "react-native";

// Manrope ships one font file per weight, so a weight class must become a font-family class.
const FAMILY_BY_WEIGHT = [
  [/(^|\s)font-(extrabold|bold|black)(?=\s|$)/, "font-manrope-extrabold"],
  [/(^|\s)font-(semibold|medium)(?=\s|$)/, "font-manrope-semibold"],
];

export default function Text({ className = "", ...props }) {
  let family = "font-manrope";
  let rest = className;
  for (const [pattern, name] of FAMILY_BY_WEIGHT) {
    if (pattern.test(rest)) {
      family = name;
      rest = rest.replace(pattern, " ");
      break;
    }
  }
  return <RNText className={`${family} ${rest}`.trim()} {...props} />;
}
