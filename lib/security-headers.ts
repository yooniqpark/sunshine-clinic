/** Same-origin administrator previews remain embeddable; scripts, media and fonts are unrestricted. */
export function commonSecurityHeaders() {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  ];
}

export function publicSecurityRules() {
  return [
    { source: "/:path*", headers: commonSecurityHeaders() },
    {
      source: "/:path*",
      has: [
        { type: "host" as const, value: "(?:www\\.)?mysunshineclinic\\.com" },
        { type: "header" as const, key: "x-forwarded-proto", value: "https" },
      ],
      // Do not preload or cover unrelated subdomains; local HTTP previews are unaffected.
      headers: [{ key: "Strict-Transport-Security", value: "max-age=31536000" }],
    },
  ];
}
