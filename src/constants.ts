export const PLAN_VALUES = ["FREE", "PRO"] as const;
export type PlanValue = (typeof PLAN_VALUES)[number];

export const USER_ROLES = ["ADMIN", "USER"] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

export const TRANSACTION_TYPES = ["IN", "OUT"] as const;
export type TransactionTypeValue = (typeof TRANSACTION_TYPES)[number];

export const FREE_PLAN_MATERIAL_LIMIT = 5;
