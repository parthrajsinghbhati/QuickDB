import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getApiError } from '../services/api';
import type { Column, JsonValue, TableRecord } from '../types';

type RecordData = Record<string, JsonValue>;

interface Props {
  columns: Column[];
  record: TableRecord | null;
  onSave: (data: RecordData) => Promise<void>;
  onClose: () => void;
}

const inputStyle = 'w-full rounded-lg border border-outline-variant/30 bg-surface-container px-3 py-2 text-on-surface focus:outline-2 focus:outline-primary';
const hasRule = (column: Column, rule: string) => column.constraints?.includes(rule);
const isGenerated = (column: Column) => hasRule(column, 'Auto Increment');
const isRequired = (column: Column) => Boolean(
  (hasRule(column, 'Not Null') || hasRule(column, 'Primary Key')) && !hasRule(column, 'Default Now'),
);
const isoDateTime = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/;

function readValue(column: Column, text: string): JsonValue {
  switch (column.type) {
    case 'String':
      return text;
    case 'Integer': {
      const number = Number(text);
      if (!/^[+-]?\d+$/.test(text.trim()) || !Number.isSafeInteger(number)) {
        throw new Error('Enter a whole number within the safe integer range.');
      }
      return number;
    }
    case 'Boolean':
      return text === 'true';
    case 'DateTime':
      if (!isoDateTime.test(text) || !Number.isFinite(Date.parse(text))) {
        throw new Error('Enter an ISO date and time with a time zone.');
      }
      return text;
    case 'Json':
      try {
        return JSON.parse(text) as JsonValue;
      } catch {
        throw new Error('Enter valid JSON.');
      }
    default:
      throw new Error('This column type is unsupported.');
  }
}

const RecordEditor = ({ columns, record, onSave, onClose }: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const data = record?.data;
  const original = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const editable = columns.filter(column => !isGenerated(column));
  const hasLegacyFields = Boolean(record && data !== original)
    || Object.keys(original).some(name => !columns.some(column => column.name === name));

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function focusField(name: string) {
    const field = dialogRef.current?.querySelector<HTMLFormElement>('form')?.elements.namedItem(name);
    if (field instanceof HTMLElement) field.focus();
  }

  function change(name: string, text: string) {
    setDraft(current => ({ ...current, [name]: text }));
    setErrors(current => ({ ...current, [name]: '' }));
    setFormError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    setFormError('');
    const fields: [string, JsonValue][] = [];
    const invalid: [string, string][] = [];

    for (const column of editable) {
      const { name } = column;
      const touched = Object.hasOwn(draft, name);
      const value = Object.hasOwn(original, name) ? original[name] : undefined;
      const text = touched ? draft[name] : '';
      if ((!touched && value == null) || (touched && text === '')) {
        if (isRequired(column)) invalid.push([name, 'This field is required.']);
        else if (!touched && value === null && !hasRule(column, 'Default Now')) fields.push([name, null]);
        continue;
      }
      try {
        const parsed = touched ? readValue(column, text) : value as JsonValue;
        if (parsed === null && isRequired(column)) invalid.push([name, 'This field is required.']);
        else fields.push([name, parsed]);
      } catch (error) {
        invalid.push([name, error instanceof Error ? error.message : 'Check this field.']);
      }
    }

    setErrors(Object.fromEntries(invalid));
    if (invalid.length) {
      focusField(invalid[0][0]);
      return;
    }

    inFlight.current = true;
    setSaving(true);
    try {
      await onSave(Object.fromEntries(fields));
    } catch (error) {
      const response = getApiError(error);
      const message = response?.data.message || 'Could not save this record. Try again.';
      const column = response?.status === 400 || response?.status === 409
        ? [...editable].sort((a, b) => b.name.length - a.name.length)
          .find(field => message.startsWith(field.name + ' '))
        : undefined;
      if (column) {
        setErrors({ [column.name]: message });
        focusField(column.name);
      } else {
        setFormError(message);
      }
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="record-editor-title"
      onCancel={event => {
        event.preventDefault();
        if (!inFlight.current) onClose();
      }}
      className="m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg rounded-2xl border border-outline-variant/30 bg-surface text-on-surface shadow-2xl backdrop:bg-black/60"
    >
      <form onSubmit={submit} noValidate aria-busy={saving} className="space-y-5 p-6">
        <h2 id="record-editor-title" className="text-xl font-bold">{record ? 'Edit record' : 'Add record'}</h2>
        {hasLegacyFields && (
          <p className="text-sm text-on-surface-variant">Saving removes fields outside the current table schema.</p>
        )}
        {editable.map((column, index) => {
          const { name, type } = column;
          const id = `record-field-${index}`;
          const value = Object.hasOwn(original, name) ? original[name] : undefined;
          const initial = value == null ? '' : type === 'Json' ? JSON.stringify(value, null, 2) : String(value);
          const fieldError = Object.hasOwn(errors, name) ? errors[name] : '';
          const props = {
            id,
            name,
            value: Object.hasOwn(draft, name) ? draft[name] : initial,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
              change(name, event.target.value),
            'aria-required': isRequired(column),
            'aria-invalid': Boolean(fieldError),
            'aria-describedby': fieldError ? id + '-error' : undefined,
            className: inputStyle,
          };
          return (
            <div key={name} className="space-y-1.5">
              <label htmlFor={id} className="block text-sm font-semibold">
                {name} <span className="font-normal text-on-surface-variant">({type}{isRequired(column) ? ', required' : ''})</span>
              </label>
              {type === 'Boolean' ? (
                <select {...props}>
                  <option value="">Leave blank</option>
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              ) : type === 'Json' ? (
                <textarea {...props} rows={3} spellCheck={false} />
              ) : (
                <input {...props} inputMode={type === 'Integer' ? 'numeric' : undefined}
                  placeholder={type === 'DateTime' ? '2026-11-28T12:00:00Z' : undefined} />
              )}
              {fieldError && <p id={id + '-error'} role="alert" className="text-sm text-error">{fieldError}</p>}
            </div>
          );
        })}
        {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" disabled={saving} onClick={onClose} className="rounded-lg px-4 py-2 disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={saving} className="cta-gradient rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-50">
            {saving ? 'Saving…' : 'Save record'}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default RecordEditor;
