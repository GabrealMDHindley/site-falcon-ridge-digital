// Shared shape for the booking calendar: contact details plus the RV park
// qualifiers. The server validates against the same allowed values the form shows.
import { ASSET_TYPES, OBJECTIVES, SITE_COUNTS } from "@/data/site";

export function clean(value: unknown, max = 500): string {
  return typeof value === "string" ? value.slice(0, max).trim() : "";
}

const isOneOf = (list: readonly string[]) => (value: string) => list.includes(value);
export const isAssetType = isOneOf(ASSET_TYPES);
export const isObjective = isOneOf(OBJECTIVES);
export const isSiteCount = isOneOf(SITE_COUNTS);

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export type LeadFields = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  parkName: string;
  assetType: string;
  siteCount: string;
  objective: string;
  message: string;
};

/** Parses and validates the form. Returns null when a required field is missing or invalid. */
export function parseLead(body: Record<string, unknown>): LeadFields | null {
  const f: LeadFields = {
    firstName: clean(body.firstName, 60),
    lastName: clean(body.lastName, 60),
    email: clean(body.email, 160),
    phone: clean(body.phone, 40),
    parkName: clean(body.parkName, 120),
    assetType: clean(body.assetType, 60),
    siteCount: clean(body.siteCount, 40),
    objective: clean(body.objective, 60),
    message: clean(body.message, 2000),
  };
  if (!f.firstName || !f.lastName || !isEmail(f.email) || !f.phone || !isAssetType(f.assetType)) return null;
  if (f.siteCount && !isSiteCount(f.siteCount)) f.siteCount = "";
  if (f.objective && !isObjective(f.objective)) f.objective = "";
  return f;
}
