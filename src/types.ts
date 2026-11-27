export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Database {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  status?: string;
  tables?: number;
  _count?: { tables: number };
}

export interface ColumnDefinition {
  type: string;
  constraints?: string[];
}

export interface Column extends ColumnDefinition {
  name: string;
}

export type ColumnSchema = Record<string, ColumnDefinition> | Column[];

export interface Table {
  id: number;
  databaseId: number;
  name: string;
  columns: ColumnSchema;
  createdAt: string;
  updatedAt: string;
  database?: Database;
}

export interface TableRecord {
  id: number;
  data: JsonValue;
}

export interface TableOption {
  id: number;
  name: string;
  database: { name: string };
}

export interface KeyMetadata {
  id: number;
  name: string;
  keyPrefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  grants: { tableId: number; canWrite: boolean; table: TableOption }[];
}
