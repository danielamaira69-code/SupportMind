import type { Role } from "@/domain/enums/role";

export type AdminUserItem = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  departmentId: string | null;
  departmentName: string | null;
  createdAt: Date;
  assignedRequestsCount: number;
  createdRequestsCount: number;
};

export type AdminDepartmentItem = {
  id: string;
  name: string;
  usersCount: number;
  requestsCount: number;
  createdAt: Date;
};

export type AdminCategoryItem = {
  id: string;
  name: string;
  requestsCount: number;
  createdAt: Date;
};

export type AdminOverviewSnapshot = {
  users: AdminUserItem[];
  departments: AdminDepartmentItem[];
  categories: AdminCategoryItem[];
};

export type CreateManagedUserData = {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  departmentId: string | null;
};

export type UpdateManagedUserData = {
  role?: Role;
  isActive?: boolean;
  departmentId?: string | null;
};

export interface AdminRepository {
  getOverview(): Promise<AdminOverviewSnapshot>;
  findUserById(id: string): Promise<{ id: string; role: Role; isActive: boolean } | null>;
  findUserByEmail(email: string): Promise<{ id: string } | null>;
  createUser(data: CreateManagedUserData): Promise<void>;
  updateUser(id: string, data: UpdateManagedUserData): Promise<void>;
  departmentExists(id: string): Promise<boolean>;
  findDepartmentByName(name: string): Promise<{ id: string } | null>;
  createDepartment(name: string): Promise<void>;
  deleteDepartmentIfUnused(id: string): Promise<"deleted" | "not_found" | "in_use">;
  findCategoryByName(name: string): Promise<{ id: string } | null>;
  createCategory(name: string): Promise<void>;
  deleteCategoryIfUnused(id: string): Promise<"deleted" | "not_found" | "in_use">;
}
