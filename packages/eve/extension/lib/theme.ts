/** Colours and small building blocks shared by the LINE cards. */

export const ACCENT = "#C2185B";
/** The accent at about 8% over white, for chip backgrounds. */
export const ACCENT_SOFT = "#C2185B14";
export const SUCCESS = "#2E7D32";
export const INK = "#1F2328";
export const MUTED = "#6B7280";
export const LINE_COLOR = "#E5E7EB";
export const ON_COLOR_MUTED = "#FFFFFFCC";

/** A coloured header: a small caption over a bold title. */
export function header(caption: string, title: string, color: string, subtitle?: string) {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: color,
    paddingAll: "16px",
    spacing: "xs",
    contents: [
      { type: "text", text: caption.toUpperCase(), color: ON_COLOR_MUTED, size: "xxs", weight: "bold" },
      { type: "text", text: title, color: "#FFFFFF", size: "xl", weight: "bold", wrap: true },
      ...(subtitle ? [{ type: "text", text: subtitle, color: ON_COLOR_MUTED, size: "sm", wrap: true }] : []),
    ],
  };
}

/** A label/value row. */
export function row(label: string, value: string) {
  return {
    type: "box",
    layout: "horizontal",
    spacing: "md",
    contents: [
      { type: "text", text: label, size: "sm", color: MUTED, flex: 2 },
      { type: "text", text: value, size: "sm", color: INK, flex: 5, wrap: true, weight: "bold" },
    ],
  };
}

/** The date and time, large, at the top of a booking card. */
export function whenBlock(dateLabel: string, timeLabel: string, color: string) {
  return {
    type: "box",
    layout: "vertical",
    cornerRadius: "12px",
    backgroundColor: color === SUCCESS ? "#2E7D3214" : ACCENT_SOFT,
    paddingAll: "14px",
    spacing: "xs",
    contents: [
      { type: "text", text: dateLabel, size: "lg", weight: "bold", color },
      { type: "text", text: timeLabel, size: "md", weight: "bold", color: INK },
    ],
  };
}
