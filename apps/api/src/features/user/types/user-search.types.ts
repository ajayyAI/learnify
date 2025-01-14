import { UserRole } from "@prisma/client";

export type TUserSearchResult = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
};

export type TUserSearchResponse = {
  items: TUserSearchResult[];
  meta: {
    query: string;
    total: number;
  };
};
