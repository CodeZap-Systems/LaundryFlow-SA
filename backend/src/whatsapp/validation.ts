// Input validation functions for WhatsApp flow

export function sanitizeText(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

export function validateService(input: string, optionCount = 3): number | null {
  const normalized = sanitizeText(input);
  if (!/^\d+$/.test(normalized)) {
    return null;
  }

  const selectedIndex = parseInt(normalized, 10);
  if (selectedIndex < 1 || selectedIndex > optionCount) {
    return null;
  }

  return selectedIndex;
}

export function validateWeight(input: string): number | null {
  const normalized = sanitizeText(input);
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }

  const weight = parseFloat(normalized);
  return weight >= 1 && weight <= 50 ? weight : null;
}

export function validateAddress(input: string): boolean {
  const normalized = sanitizeText(input);
  return normalized.length >= 8;
}

export function validateGlobalCommand(input: string): string | null {
  const cmd = sanitizeText(input).toUpperCase();
  return ["MENU", "HELP", "STATUS"].includes(cmd) ? cmd : null;
}
