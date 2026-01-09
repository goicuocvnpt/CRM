
import DOMPurify from 'dompurify';
import { marked } from 'marked';

/**
 * SECURITY UTILS
 * Centralized logic for preventing XSS and injection attacks.
 */

// 1. Sanitize simple text inputs (removes HTML tags entirely)
export const sanitizeInput = (input: string): string => {
  if (!input) return '';
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// 2. Parse Markdown safely to HTML (for AI responses)
export const parseSafeHTML = (markdownText: string): string => {
  try {
    // Convert Markdown to Raw HTML
    const rawHtml = marked.parse(markdownText) as string;
    
    // SANITIZE: Remove script tags, on* attributes, etc.
    // ALLOW: basic formatting (b, i, p, ul, li, table)
    const cleanHtml = DOMPurify.sanitize(rawHtml, {
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'ul', 'ol', 'li', 'br', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'blockquote', 'code', 'pre'],
        ALLOWED_ATTR: ['href', 'target', 'class'] 
    });
    
    return cleanHtml;
  } catch (e) {
    console.error("Error parsing HTML", e);
    return sanitizeInput(markdownText); // Fallback to plain text
  }
};

// 3. Validate Email Format Strict
export const isValidEmail = (email: string): boolean => {
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(String(email).toLowerCase());
};

// 4. Validate Password Strength (Min 8 chars, 1 number, 1 special)
export const isStrongPassword = (password: string): boolean => {
    // For this demo, we keep it simple: min 6 chars. 
    // In Stage 3 production, use: /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/
    return password.length >= 6;
}
