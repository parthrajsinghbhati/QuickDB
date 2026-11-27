import { createContext, useContext, useState, useCallback } from 'react';
import api, { getApiError } from '../services/api';
import type { Database, Table, ColumnSchema, Pagination } from '../types';

export const DatabaseContext = createContext<ReturnType<typeof useDatabaseState> | null>(null);

export const useDatabaseContext = () => {
  const value = useContext(DatabaseContext);
  if (!value) throw new Error("DatabaseProvider is required");
  return value;
};

export function useDatabaseState() {
  const [databases, setDatabases] = useState<Database[]>([]);
  const [currentDatabase, setCurrentDatabase] = useState<Database | null>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, totalPages: 0 });

  const fetchDatabases = useCallback(async (page = 1, limit = 9, search = '', sortBy = 'createdAt', order = 'desc') => {
    setLoading(true);
    try {
      const response = await api.get<{ databases: Database[]; pagination: Pagination }>(`/databases?page=${page}&limit=${limit}&search=${search}&sortBy=${sortBy}&order=${order}`);
      setDatabases(response.data.databases);
      setPagination(response.data.pagination);
      setError(null);
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to fetch databases');
    } finally {
      setLoading(false);
    }
  }, []);

  const createDatabase = async (name: string, description: string) => {
    setLoading(true);
    try {
      const response = await api.post<Database>('/databases', { name, description });
      setDatabases((prev) => [response.data, ...prev]);
      setError(null);
      return response.data;
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to create database');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchDatabaseById = useCallback(async (id: number | string) => {
    setLoading(true);
    try {
      const response = await api.get<Database>(`/databases/${id}`);
      setCurrentDatabase(response.data);
      setError(null);
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to fetch database');
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteDatabase = async (id: number | string) => {
    setLoading(true);
    try {
      await api.delete(`/databases/${id}`);
      setDatabases((prev) => prev.filter((db) => db.id !== id));
      setError(null);
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to delete database');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchTables = useCallback(async (databaseId: number | string, page = 1, limit = 9, search = '', sortBy = 'createdAt', order = 'desc') => {
    setLoading(true);
    try {
      const response = await api.get<{ tables: Table[]; pagination: Pagination }>(`/tables?databaseId=${databaseId}&page=${page}&limit=${limit}&search=${search}&sortBy=${sortBy}&order=${order}`);
      setTables(response.data.tables);
      setPagination(response.data.pagination);
      setError(null);
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to fetch tables');
    } finally {
      setLoading(false);
    }
  }, []);

  const createTable = async (databaseId: number | string, name: string, columns: ColumnSchema) => {
    setLoading(true);
    try {
      const response = await api.post<Table>('/tables', { databaseId, name, columns });
      setTables((prev) => [response.data, ...prev]);
      setError(null);
      return response.data;
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to create table');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteTable = async (id: number | string) => {
    setLoading(true);
    try {
      await api.delete(`/tables/${id}`);
      setTables((prev) => prev.filter((table) => table.id !== id));
      setError(null);
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to delete table');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    databases,
    currentDatabase,
    tables,
    loading,
    error,
    pagination,
    fetchDatabases,
    createDatabase,
    fetchDatabaseById,
    deleteDatabase,
    fetchTables,
    createTable,
    deleteTable
  };

}
