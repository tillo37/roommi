import { checkTerm } from "@/lib/domain/lease-request";
import type { ListingFilter, ListingSort } from "@/lib/data/repository";
import type { Listing } from "@/lib/domain/types";

export function matchesFilter(l: Listing, f: ListingFilter): boolean {
  const statuses = f.statuses ?? ["published"];
  if (!statuses.includes(l.status)) return false;
  if (f.ownerId && l.ownerId !== f.ownerId) return false;
  if (f.maxDeposit !== undefined && l.deposit > f.maxDeposit) return false;
  if (f.maxMonthlyRent !== undefined && l.monthlyRent > f.maxMonthlyRent) return false;
  if (f.districts?.length && !f.districts.includes(l.district)) return false;
  if (f.roomTypes?.length && !f.roomTypes.includes(l.roomType)) return false;
  if (f.moveInBy && l.availableFrom > f.moveInBy) return false;
  if (f.flags?.length && !f.flags.every((flag) => l.flags.includes(flag))) return false;
  if (f.excludeSemiBasement && l.isSemiBasement) return false;
  if (f.includeJeonse === false && l.monthlyRent === 0) return false;
  if (f.furnished && !l.furnished) return false;
  if (f.stayMonths !== undefined) {
    const term = f.stayMonths === 6 ? "semester" : "custom";
    if (checkTerm(l, term, f.stayMonths).length) return false;
  }
  if (f.landlordVerified && !l.landlordVerified) return false;
  if (f.foreignStudentsOnly && !l.acceptsForeignStudents) return false;
  if (f.query) {
    const q = f.query.toLowerCase();
    const hay = `${l.title} ${l.areaLabel} ${l.addressKo} ${l.description}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export function sortListings(list: Listing[], sort: ListingSort): Listing[] {
  const sorted = [...list];
  switch (sort) {
    case "rent_asc":
      return sorted.sort((a, b) => a.monthlyRent - b.monthlyRent);
    case "deposit_asc":
      return sorted.sort((a, b) => a.deposit - b.deposit);
    case "total_asc":
      return sorted.sort((a, b) => a.monthlyRent + a.maintenanceFee - (b.monthlyRent + b.maintenanceFee));
    case "size_desc":
      return sorted.sort((a, b) => b.sizeM2 - a.sizeM2);
    case "newest":
    default:
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}
