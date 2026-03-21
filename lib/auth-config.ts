export type UserRole = "Admin" | "Teacher" | "Analyst";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  avatar: string;
  className?: string;
  section?: string;
};

export type StoredUserRecord = AppUser & {
  passwordHash: string;
  createdAt: string;
  active: boolean;
};
