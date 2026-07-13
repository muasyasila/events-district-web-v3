// src/lib/emailValidation.ts

// ─── Valid Email Providers ──────────────────────────────────────────────────
export const VALID_PROVIDERS = [
  // Major providers
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'aol.com',
  'icloud.com',
  'me.com',
  'mac.com',
  
  // African providers
  'zoho.com',
  'protonmail.com',
  'proton.me',
  'mail.com',
  'gmx.com',
  'gmx.net',
  'web.de',
  
  // Kenyan providers
  'co.ke',
  'go.ke',
  'kenyaweb.com',
  'swiftkenya.com',
  'accesskenya.com',
  
  // Corporate (allow any valid domain)
  // We'll accept any valid domain with MX records
]

// ─── Common typos to autocorrect ────────────────────────────────────────────
export const COMMON_TYPOS: Record<string, string> = {
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'yhoo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhaoo.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'hotmai.com': 'hotmail.com',
  'hotmil.com': 'hotmail.com',
  'homtail.com': 'hotmail.com',
  'hottmail.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
}

// ─── Main Validation Function ──────────────────────────────────────────────
export interface EmailValidationResult {
  isValid: boolean
  normalizedEmail?: string
  error?: string
  warning?: string
  isCompanyEmail?: boolean
  provider?: string
}

export function validateEmail(email: string): EmailValidationResult {
  // ─── 1. Trim and lowercase ─────────────────────────────────────────────────
  const trimmed = email.trim().toLowerCase()
  
  // ─── 2. Basic format check ─────────────────────────────────────────────────
  if (!trimmed || trimmed.length === 0) {
    return { isValid: false, error: 'Email is required' }
  }
  
  if (trimmed.length > 254) {
    return { isValid: false, error: 'Email is too long' }
  }
  
  if (!trimmed.includes('@')) {
    return { isValid: false, error: 'Email must contain @ symbol' }
  }
  
  if (trimmed.startsWith('@') || trimmed.endsWith('@')) {
    return { isValid: false, error: 'Email cannot start or end with @' }
  }
  
  // ─── 3. Split into local and domain ────────────────────────────────────────
  const parts = trimmed.split('@')
  if (parts.length !== 2) {
    return { isValid: false, error: 'Invalid email format' }
  }
  
  const [localPart, domain] = parts
  
  // ─── 4. Validate local part ────────────────────────────────────────────────
  if (localPart.length < 1 || localPart.length > 64) {
    return { isValid: false, error: 'Local part must be between 1 and 64 characters' }
  }
  
  // Local part should only contain allowed characters
  const localRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/
  if (!localRegex.test(localPart)) {
    return { isValid: false, error: 'Local part contains invalid characters' }
  }
  
  // ─── 5. Validate domain ─────────────────────────────────────────────────────
  if (domain.length < 1 || domain.length > 255) {
    return { isValid: false, error: 'Invalid domain length' }
  }
  
  if (!domain.includes('.')) {
    return { isValid: false, error: 'Domain must contain a dot (.)' }
  }
  
  // Domain should have at least 2 parts
  const domainParts = domain.split('.')
  if (domainParts.length < 2 || domainParts.some(p => p.length === 0)) {
    return { isValid: false, error: 'Invalid domain format' }
  }
  
  // Domain should only contain letters, numbers, and hyphens
  const domainRegex = /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/
  if (!domainRegex.test(domain)) {
    return { isValid: false, error: 'Invalid domain format' }
  }
  
  // ─── 6. Fix common typos ────────────────────────────────────────────────────
  let finalDomain = domain
  for (const [typo, correct] of Object.entries(COMMON_TYPOS)) {
    if (domain === typo) {
      finalDomain = correct
      break
    }
  }
  
  const normalizedEmail = `${localPart}@${finalDomain}`
  const isCompanyEmail = !VALID_PROVIDERS.includes(finalDomain)
  
  // ─── 7. Check if it's a valid provider (warning only, not blocking) ──────
  const isValidProvider = VALID_PROVIDERS.includes(finalDomain)
  let warning = undefined
  if (!isValidProvider && isCompanyEmail) {
    warning = 'Company email detected. Please confirm it is correct.'
  }
  
  // ─── 8. Return result ──────────────────────────────────────────────────────
  return {
    isValid: true,
    normalizedEmail,
    warning,
    isCompanyEmail,
    provider: finalDomain,
  }
}

// ─── Validate and format for database ──────────────────────────────────────
export function validateAndFormatEmail(email: string): {
  valid: boolean
  formattedEmail?: string
  error?: string
} {
  const result = validateEmail(email)
  
  if (!result.isValid) {
    return { valid: false, error: result.error }
  }
  
  return {
    valid: true,
    formattedEmail: result.normalizedEmail,
  }
}

// ─── Check if email is from a free provider ────────────────────────────────
export function isFreeEmail(email: string): boolean {
  const result = validateEmail(email)
  if (!result.isValid || !result.provider) return false
  return VALID_PROVIDERS.includes(result.provider)
}

// ─── Get email provider ────────────────────────────────────────────────────
export function getEmailProvider(email: string): string | null {
  const result = validateEmail(email)
  if (!result.isValid) return null
  return result.provider || null
}