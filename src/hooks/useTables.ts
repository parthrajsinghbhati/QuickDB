import { useDatabaseContext } from '../context/databaseState';

const useTables = () => {
  const {
    tables,
    loading,
    error,
    pagination,
    fetchTables,
    createTable,
    deleteTable
  } = useDatabaseContext();

  return {
    tables,
    loading,
    error,
    pagination,
    fetchTables,
    createTable,
    deleteTable
  };
};

export default useTables;
