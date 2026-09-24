// src/lib/emailStyles.ts

// ─── Brand Colors ──────────────────────────────────────────────────────────────
export const brand = {
  gold: '#D4AF37',
  goldAccessible: '#8A6800',
  goldLight: '#FFF2A8',
  goldDark: '#B8960F',
  black: '#1a1a1a',
  dark: '#0D0D0D',
  white: '#FFFFFF',
  gray: '#888888',
  lightGray: '#f5f5f5',
  border: '#e0e0e0',
  red: '#c62828',
  orange: '#e65100',
  green: '#2e7d32',
  blue: '#1a73e8',
}

// ─── Shared Email Header ──────────────────────────────────────────────────────
export function getEmailHeader() {
  return `
    <div style="text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #0D0D0D 0%, #1a1a1a 100%); border-bottom: 2px solid ${brand.gold};">
      <div style="display: inline-block; text-align: right; line-height: 1;">
        <div style="font-size: 28px; font-weight: 300; letter-spacing: 4px; color: ${brand.white};">
          Events<span style="color: ${brand.gold}; font-weight: 700;">District</span>
        </div>
        <div style="margin-top: 4px; color: #c5c5c5; font-family: Georgia, 'Times New Roman', serif; font-size: 13px; font-style: italic; line-height: 1.2; letter-spacing: 0; white-space: nowrap;">
          By Shakeys Cakes &amp; Events
        </div>
      </div>
    </div>
  `
}

// ─── Shared Email Footer ──────────────────────────────────────────────────────
export function getEmailFooter() {
  return `
    <div style="text-align: center; padding: 20px; font-size: 12px; color: #4A4A4A; border-top: 1px solid ${brand.border}; margin-top: 20px; background-color: #FFFFFF;">
      <p style="margin: 0 0 4px 0;">© ${new Date().getFullYear()} Events District. All rights reserved.</p>
      <p style="margin: 0; font-size: 11px;">
        <a href="https://eventsdistrict.co.ke" style="color: ${brand.goldAccessible}; text-decoration: underline;">eventsdistrict.co.ke</a>
        &nbsp;·&nbsp;
        <a href="mailto:hello@eventsdistrict.co.ke" style="color: ${brand.goldAccessible}; text-decoration: underline;">hello@eventsdistrict.co.ke</a>
      </p>
      <p style="margin: 6px 0 0 0; font-size: 10px; color: #5A5A5A; overflow-wrap: anywhere; word-break: break-word;">
        <span style="display: block;">+254 768 842 000</span>
        <span style="display: block; margin-top: 3px;">WhatsApp: +254 768 842 000</span>
      </p>
    </div>
  `
}

// ─── Shared Button Style ─────────────────────────────────────────────────────
export function getButtonStyle() {
  return `
    display: inline-block;
    background: linear-gradient(135deg, ${brand.gold} 0%, ${brand.goldDark} 100%);
    color: ${brand.black};
    text-decoration: none;
    padding: 12px 32px;
    border-radius: 50px;
    font-weight: 700;
    font-size: 14px;
    text-transform: uppercase;
    letter-spacing: 1px;
  `
}

// ─── Shared Container Style ──────────────────────────────────────────────────
export function getContainerStyle() {
  return `
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
    background-color: #ffffff;
    border-radius: 16px;
    border: 1px solid ${brand.border};
    box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  `
}

// ─── Shared Content Style ────────────────────────────────────────────────────
export function getContentStyle() {
  return `
    padding: 30px 20px;
    color: ${brand.black};
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    line-height: 1.6;
  `
}

// ─── Shared Heading Style ────────────────────────────────────────────────────
export function getHeadingStyle() {
  return `
    font-size: 24px;
    font-weight: 300;
    margin: 0 0 10px 0;
    color: ${brand.black};
  `
}

// ─── Shared Card Style ───────────────────────────────────────────────────────
export function getCardStyle() {
  return `
    background: #f8f6f3;
    border-radius: 12px;
    padding: 20px;
    margin: 15px 0;
    border-left: 4px solid ${brand.gold};
  `
}

// ─── Shared Price Style ──────────────────────────────────────────────────────
export function getPriceStyle() {
  return `
    font-size: 32px;
    font-weight: 300;
    color: ${brand.gold};
    margin: 10px 0;
  `
}

// ─── Shared Divider ──────────────────────────────────────────────────────────
export function getDivider() {
  return `
    <hr style="border: none; border-top: 1px solid ${brand.border}; margin: 25px 0;">
  `
}

// ─── Wrap any content in a professional email template ──────────────────────
export function wrapInEmailTemplate(content: string, subject: string): string {
  return `
    <!DOCTYPE html>
    <html lang="en" style="background-color: #F3F3F3; color-scheme: light only;">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="color-scheme" content="light only">
      <meta name="supported-color-schemes" content="light">
      <title>${subject}</title>
      <style>
        :root { color-scheme: light only; }
        html, body { background-color: #F3F3F3 !important; color: #242424 !important; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          line-height: 1.6;
          color: #242424 !important;
          margin: 0;
          padding: 0;
          background-color: #F3F3F3 !important;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #FFFFFF !important;
        }
        .button {
          display: inline-block;
          background: linear-gradient(135deg, ${brand.gold} 0%, ${brand.goldDark} 100%);
          color: #171717 !important;
          text-decoration: none;
          padding: 12px 32px;
          border-radius: 50px;
          font-weight: 700;
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .button:hover { opacity: 0.9; }
        .header { text-align: center; padding: 30px 20px; background: #111111 !important; border-bottom: 2px solid ${brand.gold}; }
        .logo-lockup { display: inline-block; text-align: right; line-height: 1; }
        .logo { font-size: 28px; font-weight: 300; letter-spacing: 4px; color: #FFFFFF !important; }
        .logo span { color: #F1C84B !important; font-weight: 700; }
        .logo-subtitle { margin-top: 4px; color: #E0E0E0 !important; font-family: Georgia, 'Times New Roman', serif; font-size: 13px; font-style: italic; line-height: 1.2; letter-spacing: 0; white-space: nowrap; }
        .content { padding: 30px 20px; color: #242424 !important; background-color: #FFFFFF !important; }
        .content p[style*="color: #555"], .content p[style*="color: #888"], .content p[style*="color: #999"], .content li[style*="color: #555"], .content li[style*="color: #888"], .content li[style*="color: #999"] { color: #3D3D3D !important; }
        .content a { color: ${brand.goldAccessible} !important; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #4A4A4A !important; background-color: #FFFFFF !important; border-top: 1px solid ${brand.border}; margin-top: 20px; }
        .footer p { color: #4A4A4A !important; }
        .footer a { color: ${brand.goldAccessible} !important; text-decoration: underline; }
        .gold-text { color: ${brand.goldAccessible} !important; }
        .gold-border { border-left: 4px solid ${brand.gold}; }
        .gold-bg { background: linear-gradient(135deg, ${brand.gold} 0%, ${brand.goldDark} 100%); }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
  <div class="logo-lockup">
    <div class="logo">Events<span>District</span></div>
    <div class="logo-subtitle">By Shakeys Cakes &amp; Events</div>
  </div>
</div>
        <div class="content">
          ${content}
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} Events District. All rights reserved.</p>
          <p><a href="https://eventsdistrict.co.ke" style="color: ${brand.goldAccessible}; text-decoration: underline;">eventsdistrict.co.ke</a></p>
          <p style="font-size: 11px; color: #5A5A5A; overflow-wrap: anywhere; word-break: break-word;">
            <span style="display: block;">+254 768 842 000</span>
            <span style="display: block; margin-top: 3px;">WhatsApp: +254 768 842 000</span>
          </p>
        </div>
      </div>
    </body>
    </html>
  `
}

// ─── Helper: Format Currency ─────────────────────────────────────────────────
export function formatCurrency(amount: number): string {
  return `KES ${amount.toLocaleString()}`
}

// ─── Helper: Format Date ─────────────────────────────────────────────────────
export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}
