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

export function stripEmailEmoji(value: string): string {
  return value
    .replace(
      /(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}|\p{Extended_Pictographic})/gu,
      (symbol) => (symbol === '©' || symbol === '®' || symbol === '™' ? symbol : '')
    )
    .replace(/[\uFE0E\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007E}]/gu, '')
    .replace(/[ \t]+([,.;!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
}

// ─── Shared Email Header ──────────────────────────────────────────────────────
export function getEmailHeader() {
  return `
    <div style="text-align: left; padding: 0 0 18px; border-bottom: 1px solid ${brand.border};">
      <div style="display: inline-block; text-align: left; line-height: 1;">
        <div style="font-size: 22px; font-weight: 400; letter-spacing: 1px; color: ${brand.black};">
          Events<span style="color: ${brand.gold}; font-weight: 700;">District</span>
        </div>
        <div style="margin-top: 5px; color: ${brand.gray}; font-family: Georgia, 'Times New Roman', serif; font-size: 12px; font-style: italic; line-height: 1.2; letter-spacing: 0;">
          By Shakeys Cakes &amp; Events
        </div>
      </div>
    </div>
  `
}

// ─── Shared Email Footer ──────────────────────────────────────────────────────
export function getEmailFooter() {
  return `
    <div style="text-align: left; padding: 18px 0 0; font-size: 12px; color: ${brand.gray}; border-top: 1px solid ${brand.border}; margin-top: 18px;">
      <p style="margin: 0 0 6px 0;">© ${new Date().getFullYear()} Events District. All rights reserved.</p>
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
    background-color: ${brand.gold};
    background-image: linear-gradient(135deg, ${brand.gold} 0%, ${brand.goldDark} 100%);
    border: 1px solid ${brand.goldDark};
    color: #171717 !important;
    text-decoration: none;
    padding: 14px 28px;
    border-radius: 10px;
    font-weight: 700;
    font-size: 15px;
    line-height: 20px;
    text-align: center;
    text-transform: none;
    letter-spacing: 0.01em;
    box-shadow: 0 3px 10px rgba(138, 104, 0, 0.18);
  `
}

// ─── Shared Container Style ──────────────────────────────────────────────────
export function getContainerStyle() {
  return `
    max-width: 600px;
    margin: 0 auto;
    padding: 0 24px;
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
  const styledContent = content.replace(
    /class="button"/g,
    `class="button" style="${getButtonStyle()}"`
  )

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="color-scheme" content="light dark">
      <meta name="supported-color-schemes" content="light dark">
      <title>${subject}</title>
      <style>
        :root { color-scheme: light dark; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          line-height: 1.6;
          color: #242424;
          margin: 0;
          padding: 0;
          background-color: #FFFFFF;
        }
        .container {
          width: 100%;
          width: 100%;
          max-width: 600px;
          margin: 0 auto !important;
          padding: 0;
          background-color: transparent;
        }
        .button {
          display: inline-block;
          background-color: ${brand.gold};
          background-image: linear-gradient(135deg, ${brand.gold} 0%, ${brand.goldDark} 100%);
          color: #171717 !important;
          text-decoration: none;
          padding: 14px 28px;
          border: 1px solid ${brand.goldDark};
          border-radius: 10px;
          font-weight: 700;
          font-size: 15px;
          line-height: 20px;
          text-align: center;
          text-transform: none;
          letter-spacing: 0.01em;
          box-shadow: 0 3px 10px rgba(138, 104, 0, 0.18);
        }
        .button:hover { opacity: 0.9; }
        .header { padding: 0 0 18px; border-bottom: 1px solid #E0E0E0; }
        .logo-lockup { display: inline-block; text-align: left; line-height: 1; }
        .logo { font-size: 22px; font-weight: 400; letter-spacing: 1px; color: #1A1A1A; }
        .logo span { color: ${brand.goldAccessible}; font-weight: 700; }
        .logo-subtitle { margin-top: 5px; color: #777777; font-family: Georgia, 'Times New Roman', serif; font-size: 12px; font-style: italic; line-height: 1.2; letter-spacing: 0; }
        .content { padding: 26px 0 22px; color: #242424; background-color: transparent; }
        .content a:not(.button) { color: ${brand.goldAccessible}; }
        .footer { padding: 18px 0 0; font-size: 12px; color: #666666; border-top: 1px solid #E0E0E0; }
        .footer p { color: inherit; }
        .footer a { color: ${brand.goldAccessible}; text-decoration: underline; }
        @media only screen and (max-width: 620px) {
          .container { width: 100% !important; }
          .content { padding: 22px 0 18px !important; }
          .button { display: block !important; width: 100% !important; padding: 14px 20px !important; box-sizing: border-box; }
        }
        @media (prefers-color-scheme: dark) {
          body { color: #F2F2F2 !important; background-color: #121212 !important; }
          .container, .content { color: #F2F2F2 !important; background-color: transparent !important; }
          .content p, .content li, .content h1, .content h2, .content h3 { color: #E5E5E5 !important; }
          .content a:not(.button), .footer a { color: #E8C75A !important; }
          .header, .footer { border-color: #3A3A3A !important; }
          .logo { color: #F2F2F2 !important; }
          .logo span { color: #E8C75A !important; }
          .logo-subtitle, .footer, .footer p { color: #B8B8B8 !important; }
          .content div[style*="background: #f8f6f3"],
          .content div[style*="background: #fff8e1"],
          .content div[style*="background: #fff3e0"],
          .content div[style*="background: #ffebee"],
          .content div[style*="background: #f9f5f0"],
          .content div[style*="background: #d4edda"] {
            background: #202020 !important;
            border-left-color: #E8C75A !important;
          }
          .content div[style*="background: #ffebee"] p { color: #FFB4AB !important; }
          .content .button { color: #171717 !important; }
        }
      </style>
    </head>
    <body style="margin: 0; padding: 24px 20px; background-color: #FFFFFF; color: #242424;">
      <table role="presentation" class="container" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; margin: 0 auto; padding: 0; background-color: transparent;">
        <tr>
          <td class="header" style="padding: 0 0 18px; border-bottom: 1px solid #E0E0E0;">
            <div class="logo-lockup" style="display: inline-block; text-align: left; line-height: 1;">
              <div class="logo" style="font-size: 22px; font-weight: 400; letter-spacing: 1px; color: #1A1A1A;">Events<span style="color: ${brand.goldAccessible}; font-weight: 700;">District</span></div>
              <div class="logo-subtitle" style="margin-top: 5px; color: #777777; font-family: Georgia, 'Times New Roman', serif; font-size: 12px; font-style: italic; line-height: 1.2;">By Shakeys Cakes &amp; Events</div>
            </div>
          </td>
        </tr>
        <tr>
          <td class="content" style="padding: 26px 0 22px; color: #242424; background-color: transparent;">
            ${styledContent}
          </td>
        </tr>
        <tr>
          <td class="footer" style="padding: 18px 0 0; font-size: 12px; color: #666666; border-top: 1px solid #E0E0E0;">
            <p style="margin: 0 0 6px;">© ${new Date().getFullYear()} Events District. All rights reserved.</p>
            <p style="margin: 0 0 6px;"><a href="https://eventsdistrict.co.ke" style="color: ${brand.goldAccessible}; text-decoration: underline;">eventsdistrict.co.ke</a></p>
            <p style="margin: 0; font-size: 11px; color: #5A5A5A; overflow-wrap: anywhere; word-break: break-word;">
              <span style="display: block;">+254 768 842 000</span>
              <span style="display: block; margin-top: 3px;">WhatsApp: +254 768 842 000</span>
            </p>
          </td>
        </tr>
      </table>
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
