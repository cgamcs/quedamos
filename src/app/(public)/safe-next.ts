/** Only same-site paths are allowed as post-login destinations. */
export function safeNext(value: string | string[] | undefined, fallback = "/grupos") {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.startsWith("/") && !v.startsWith("//") ? v : fallback;
}
