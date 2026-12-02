declare module 'virtual:question-bank' {
  const bank: unknown;
  export default bank;
}

declare module 'virtual:flags' {
  /** Country code -> flag SVG as a data URL. */
  const flags: Record<string, string>;
  export default flags;
}
