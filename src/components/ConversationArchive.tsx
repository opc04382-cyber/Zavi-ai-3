import { useState } from "react";
import { listConversationHistoryPage, listMemoryHistoryPage } from "../lib/dataService";
import type { ConversationMessage, UserMemory } from "../types/ecosystem";

export function ConversationArchive({ accountId }: { accountId: string }) {
  const [items, setItems] = useState<ConversationMessage[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function load(reset: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const page = await listConversationHistoryPage(accountId, reset ? undefined : cursor ?? undefined);
      setItems(old => reset ? page.items : [...old, ...page.items.filter(item => !old.some(prev => prev.id === item.id))]);
      setCursor(page.nextCursor);
      setLoaded(true);
    } catch { setError("Could not load saved conversation history. Try refreshing."); }
    finally { setBusy(false); }
  }
  return <section className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4">
    <h3 className="font-semibold">Saved conversations</h3>
    <p className="text-xs text-gray-300">Saved text and voice transcripts, newest first. Older pages remain available.</p>
    <button type="button" disabled={busy} onClick={() => void load(true)} className="zavi-theme-button">{loaded ? "Refresh history" : "Open saved history"}</button>
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    {loaded && !items.length && <p className="text-sm text-gray-400">No saved conversations yet.</p>}
    <div className="space-y-2 max-h-[440px] overflow-y-auto">
      {items.map(item => <article key={item.id} className="rounded-xl border border-white/10 p-3">
        <p className="text-xs font-semibold text-gray-300">{item.role === "user" ? "You" : "ZAVI AI"}</p>
        <p className="text-sm whitespace-pre-wrap break-words">{item.text}</p>
      </article>)}
    </div>
    {cursor && <button type="button" disabled={busy} onClick={() => void load(false)} className="zavi-theme-button">Load older conversations</button>}
    {busy && <p role="status" className="text-xs">Loading saved messages…</p>}
  </section>;
}

export function OlderMemories({ accountId, recent, onDelete }: { accountId: string; recent: UserMemory[]; onDelete: (id: string) => Promise<void> }) {
  const [items, setItems] = useState<UserMemory[]>([]);
  const [cursor, setCursor] = useState<string | null>(recent.length === 50 ? recent[recent.length - 1].id : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    if (!cursor || busy) return;
    setBusy(true);
    setError("");
    try {
      const page = await listMemoryHistoryPage(accountId, cursor);
      setItems(old => [...old, ...page.items.filter(item => !old.some(prev => prev.id === item.id))]);
      setCursor(page.nextCursor);
    } catch { setError("Could not load older memories. Reopen Memory to retry."); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    try { await onDelete(id); setItems(old => old.filter(item => item.id !== id)); }
    catch { setError("Could not delete this saved memory."); }
  }
  return <div className="space-y-2">
    {items.filter(item => !recent.some(m => m.id === item.id)).map(item => <article key={item.id} className="rounded-xl border border-white/10 p-3">
      <p className="text-sm font-semibold">{item.title}</p><p className="text-xs text-gray-300 whitespace-pre-wrap">{item.content}</p>
      <button type="button" onClick={() => void remove(item.id)} className="text-xs text-red-300 mt-2">Delete memory</button>
    </article>)}
    {cursor && <button type="button" disabled={busy} onClick={() => void load()} className="zavi-theme-button">Load older memories</button>}
    {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
  </div>;
}
