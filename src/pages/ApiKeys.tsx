import type { KeyMetadata, TableOption } from '../types';
import React, { useState, useEffect } from 'react';
import { Key, Plus, Trash2, Copy, Check, AlertCircle, Loader } from 'lucide-react';
import DashboardNavbar from '../components/DashboardNavbar';
import Sidebar from '../components/Sidebar';
import api, { getApiError } from '../services/api';

const keyMetadata = ({ id, name, keyPrefix, createdAt, lastUsedAt, grants = [] }: KeyMetadata) => (
  { id, name, keyPrefix, createdAt, lastUsedAt, grants }
);

const ApiKeys = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [apiKeys, setApiKeys] = useState<KeyMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [tableId, setTableId] = useState('');
  const [access, setAccess] = useState('read');
  const [tables, setTables] = useState<TableOption[]>([]);
  const [nextAfter, setNextAfter] = useState<number | null>(null);
  const [loadingTables, setLoadingTables] = useState(true);
  const [tablesError, setTablesError] = useState(false);
  const [newKey, setNewKey] = useState<{ id: number; secret: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const fetchApiKeys = async () => {
    try {
      const response = await api.get<KeyMetadata[]>('/keys');
      setApiKeys(response.data.map(keyMetadata));
      setError(null);
    } catch {
      setError('Failed to fetch API keys');
    } finally {
      setLoading(false);
    }
  };

  const fetchTablePage = async (after: number | null = null) => {
    setLoadingTables(true);
    setTablesError(false);
    try {
      const response = await api.get<{ tables: TableOption[]; nextAfter: number | null }>(after === null ? '/keys/tables' : `/keys/tables?after=${after}`);
      setTables((current) => after === null ? response.data.tables : [...current, ...response.data.tables]);
      setNextAfter(response.data.nextAfter);
    } catch {
      setTablesError(true);
    } finally {
      setLoadingTables(false);
    }
  };

  useEffect(() => {
    fetchApiKeys();
    fetchTablePage();
  }, []);

  const handleCreateKey = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || creating || !newKeyName.trim() || !tableId) return;
    setCreating(true);
    try {
      const response = await api.post<KeyMetadata & { key: string }>('/keys', { name: newKeyName.trim(), tableId: Number(tableId), access });
      const { key } = response.data;
      const metadata = keyMetadata(response.data);
      setApiKeys((current) => [metadata, ...current]);
      setNewKey({ id: metadata.id, secret: key });
      setCopied(false);
      setNewKeyName('');
      setAccess('read');
      setError(null);
    } catch (err) {
      setError(getApiError(err)?.data?.message || 'Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeKey = async (id: number) => {
    if (!window.confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) return;
    try {
      await api.delete(`/keys/${id}`);
      setApiKeys((current) => current.filter(key => key.id !== id));
      setNewKey((current) => current?.id === id ? null : current);
    } catch {
      setError('Failed to revoke API key');
    }
  };

  const handleCopy = async () => {
    if (!newKey) return;
    try {
      await navigator.clipboard.writeText(newKey.secret);
      setCopied(true);
    } catch {
      setError('Could not copy the key. Select and copy it manually.');
    }
  };

  return (
    <div className="min-h-screen bg-background font-body text-on-background transition-colors">
      <DashboardNavbar toggleSidebar={toggleSidebar} />
      <Sidebar isOpen={sidebarOpen} />
      
      <div className={`transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-0'}`}>
        <div className="max-w-4xl mx-auto px-8 py-10">
          
          <div className="mb-10">
            <h1 className="text-4xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-2">API Keys</h1>
            <p className="text-on-surface-variant text-lg">Secure cryptographic access points for your environment.</p>
          </div>

          {/* Create Key Section */}
          <div className="glass-card rounded-[2rem] border border-outline-variant/20 p-8 mb-10 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[80px] -mr-32 -mt-32 pointer-events-none"></div>
            <h2 className="text-2xl font-bold text-on-surface mb-6 flex items-center gap-3 relative z-10">
              <div className="p-2.5 bg-primary-container/20 rounded-xl border border-primary/20">
                 <Plus className="w-5 h-5 text-primary" strokeWidth={3} />
              </div>
              Provision Access Token
            </h2>
            <form method="post" onSubmit={handleCreateKey} className="relative z-10 grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm font-semibold">
                API key name
                <input
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Ex: Production Vercel App"
                  className="flex-1 bg-surface-container border border-outline-variant/20 rounded-xl px-5 py-4 text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium shadow-inner"
                />
              </label>
              <div>
                <label className="flex flex-col gap-2 text-sm font-semibold">
                  Table
                  <select name="tableId" required value={tableId} onChange={(event) => setTableId(event.target.value)} className="min-w-0 rounded-xl border border-outline-variant/20 bg-surface-container px-4 py-4 text-on-surface">
                    <option value="">{loadingTables && tables.length === 0 ? 'Loading tables…' : 'Choose a table'}</option>
                    {tables.map((table) => <option key={table.id} value={table.id}>{table.database.name} / {table.name}</option>)}
                  </select>
                </label>
                {!loadingTables && !tablesError && tables.length === 0 && (
                  <p className="mt-2 text-sm text-on-surface-variant">Create a table before generating a key.</p>
                )}
                {tablesError && <p role="alert" className="mt-2 text-sm text-error">Could not load tables.</p>}
                {(nextAfter !== null || tablesError) && (
                  <button type="button" disabled={loadingTables} onClick={() => fetchTablePage(nextAfter)} className="mt-2 text-sm font-semibold text-primary disabled:opacity-50">
                    {loadingTables ? 'Loading…' : tablesError ? 'Retry loading tables' : 'Load more tables'}
                  </button>
                )}
              </div>
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Permissions
                <select name="access" value={access} onChange={(event) => setAccess(event.target.value)} className="rounded-xl border border-outline-variant/20 bg-surface-container px-4 py-4 text-on-surface">
                  <option value="read">Read only</option>
                  <option value="read-write">Read and write</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={loading || creating || !newKeyName.trim() || !tableId}
                className="cta-gradient neon-bloom self-end disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-8 py-4 rounded-xl transition-transform hover:scale-[1.02] flex items-center justify-center gap-3 shadow-lg"
              >
                {creating ? <Loader className="animate-spin" size={20} /> : <Plus size={20} strokeWidth={3} />}
                Generate Token
              </button>
            </form>
          </div>

          {newKey && (
            <section aria-labelledby="new-key-title" className="glass-card mb-8 rounded-2xl border border-primary/30 p-5">
              <h2 id="new-key-title" className="text-lg font-bold">Copy your new API key</h2>
              <p className="mt-1 text-sm text-on-surface-variant">Store this key in a server-side secret. You can only see it here.</p>
              <code className="mt-3 block select-all break-all rounded-lg bg-surface-container p-3 text-primary">{newKey.secret}</code>
              <div className="mt-4 flex gap-3">
                <button type="button" onClick={handleCopy} className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-bold text-primary">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied' : 'Copy key'}
                </button>
                <button type="button" onClick={() => setNewKey(null)} className="rounded-lg px-4 py-2 text-sm font-semibold text-on-surface-variant">Done</button>
              </div>
            </section>
          )}

          {/* Error Message */}
          {error && (
            <div role="alert" className="mb-8 p-5 bg-error-container/20 border border-error/30 rounded-2xl text-error font-medium flex items-center gap-3">
              <AlertCircle size={22} className="flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Keys List */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-on-surface mb-6 flex items-center gap-3">
              <div className="p-2.5 bg-secondary-container/20 rounded-xl border border-secondary/20">
                <Key className="w-5 h-5 text-secondary" />
              </div>
              Active Authentication Tokens
            </h2>
            
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <div className="relative">
                  <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                  <div className="border-4 border-primary border-t-transparent rounded-full w-12 h-12 animate-spin"></div>
                </div>
              </div>
            ) : apiKeys.length === 0 ? (
              <div className="text-center py-20 border-2 border-dashed border-outline-variant/10 rounded-3xl bg-surface-container-low/50">
                <p className="text-on-surface-variant font-medium text-lg mb-2">No active tokens.</p>
                <p className="text-on-surface-variant/60">Generate an API key to securely connect applications.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {apiKeys.map((key) => (
                  <div key={key.id} className="glass-card bg-surface-container-low/50 p-6 rounded-[1.5rem] border border-outline-variant/10 flex items-center justify-between group hover:border-primary/30 transition-all hover:shadow-[0_8px_30px_rgb(186,158,255,0.05)]">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="font-bold text-on-surface text-lg">{key.name}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant bg-surface-container-high px-2 py-1 rounded border border-outline-variant/5">
                          Created {new Date(key.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})}
                        </span>
                      </div>
                      {key.keyPrefix && <code className="inline-block rounded-lg bg-surface-container px-4 py-2 font-mono text-sm text-primary">{key.keyPrefix}…</code>}
                      {key.grants.length === 0 ? (
                        <p className="mt-3 text-sm text-on-surface-variant">No table access</p>
                      ) : (
                        <ul aria-label="Table permissions" className="mt-3 space-y-1 text-sm text-on-surface-variant">
                          {key.grants.map((grant) => (
                            <li key={grant.tableId}>{grant.table.database.name} / {grant.table.name} · {grant.canWrite ? 'Read and write' : 'Read only'}</li>
                          ))}
                        </ul>
                      )}
                      {key.lastUsedAt && (
                        <p className="text-xs font-mono font-medium text-on-surface-variant/70 mt-3 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80"></span>
                          Last executed: {new Date(key.lastUsedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleRevokeKey(key.id)}
                      className="p-3 bg-surface-container hover:bg-error-container/20 text-on-surface-variant hover:text-error rounded-xl transition-colors ml-6 border border-outline-variant/5 hover:border-error/20 cursor-pointer"
                      title="Revoke Configuration"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiKeys;
