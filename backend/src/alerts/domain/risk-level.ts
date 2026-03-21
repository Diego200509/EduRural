export type RiskLevel = 'low' | 'medium' | 'high';

export const RISK_ORDER: Record<RiskLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export function parseRiskLevel(v: string | undefined): RiskLevel | null {
  if (v === 'low' || v === 'medium' || v === 'high') return v;
  return null;
}
