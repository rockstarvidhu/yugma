export type AccountHeaderData = {
  name: string;
  email?: string;
  initials: string;
  wishlist: string[];
  cartCount?: number;
  collectionsAvailable: boolean;
};

export function accountInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((word) => [...word][0]?.toLocaleUpperCase() ?? "")
      .join("") || "Y"
  );
}
