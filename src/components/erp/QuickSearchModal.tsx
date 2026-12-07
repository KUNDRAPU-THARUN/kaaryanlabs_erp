import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import { WorkspaceId } from '@/types/erp';
import { getTabsForView } from './workspaceTabs';

interface SearchItem {
  id: string;
  category: 'Page' | 'Student' | 'Library' | 'Sports' | 'Hostel' | 'Mess';
  title: string;
  subtitle: string;
  workspace: WorkspaceId;
  tab: string;
}

export function QuickSearchModal() {
  const {
    searchOpen,
    setSearchOpen,
    setActiveWorkspace,
    setActiveTab,
    viewMode,
    students,
    books,
    facilities,
    hostelRooms,
    messInventory,
  } = useERP();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('All');

  const items = useMemo<SearchItem[]>(() => {
    const out: SearchItem[] = [];
    (['library', 'sports', 'hostel', 'mess', 'central'] as WorkspaceId[]).forEach((ws) => {
      getTabsForView(ws, viewMode).forEach((tab) => {
        out.push({
          id: `pg-${ws}-${tab.id}`,
          category: 'Page',
          title: `${ws.toUpperCase()} — ${tab.label}`,
          subtitle: `Jump to ${tab.label} module`,
          workspace: ws,
          tab: tab.id,
        });
      });
    });

    students.forEach((s) =>
      out.push({
        id: `st-${s.id}`,
        category: 'Student',
        title: `${s.name} (${s.rollNo})`,
        subtitle: `${s.department} · Room ${s.hostelRoom} · ${s.messPlan}`,
        workspace: 'central',
        tab: 'nodues',
      })
    );
    books.forEach((b) =>
      out.push({
        id: `bk-${b.id}`,
        category: 'Library',
        title: b.title,
        subtitle: `${b.isbn} · ${b.availableCopies}/${b.totalCopies} available`,
        workspace: 'library',
        tab: 'catalogue',
      })
    );
    facilities.forEach((f) =>
      out.push({
        id: `fc-${f.id}`,
        category: 'Sports',
        title: f.name,
        subtitle: `${f.category} · ${f.currentOccupancy}/${f.capacity} live`,
        workspace: 'sports',
        tab: 'facilities',
      })
    );
    hostelRooms.forEach((r) =>
      out.push({
        id: `rm-${r.id}`,
        category: 'Hostel',
        title: `Room ${r.roomNo} (${r.block})`,
        subtitle: `${r.type} · ${r.occupied}/${r.capacity} beds (${r.status})`,
        workspace: 'hostel',
        tab: 'rooms',
      })
    );
    messInventory.forEach((m) =>
      out.push({
        id: `ms-${m.id}`,
        category: 'Mess',
        title: m.name,
        subtitle: `${m.stockQty} ${m.unit} in stock · Expires in ${m.daysToExpiry}d`,
        workspace: 'mess',
        tab: 'inventory',
      })
    );
    return out;
  }, [students, books, facilities, hostelRooms, messInventory, viewMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => catFilter === 'All' || item.category === catFilter)
      .filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [items, query, catFilter]);

  if (!searchOpen) return null;

  const categories = ['All', 'Page', 'Student', 'Library', 'Sports', 'Hostel', 'Mess'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-20 backdrop-blur-sm"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-edge bg-card shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-edge px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted" />
          <input
            autoFocus
            aria-label="Search campus ERP records"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, students, ISBN books, facilities, hostel rooms, or stock..."
            className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close quick search"
            onClick={() => setSearchOpen(false)}
            className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-edge bg-subtle/50 px-4 py-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                catFilter === cat
                  ? 'bg-accent-primary text-white'
                  : 'bg-card text-ink-secondary border border-edge hover:text-ink-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="max-h-80 divide-y divide-edge overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-secondary">
              No matching records found for "{query}".
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveWorkspace(item.workspace);
                  setActiveTab(item.tab);
                  setSearchOpen(false);
                  setQuery('');
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-subtle"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-edge bg-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                      {item.category}
                    </span>
                    <span className="text-xs font-semibold text-ink-primary">{item.title}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-secondary">{item.subtitle}</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-edge bg-subtle/40 px-4 py-2 text-[11px] text-ink-muted">
          <span>Tip: Search across all 5 campus workspaces simultaneously</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
