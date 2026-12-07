import React from 'react';
import { Copy } from 'lucide-react';
import { Modal } from '@/components/erp/UIComponents';
import { useERP } from '@/context/ERPContext';
import { BookTitle } from '@/types/erp';

export function CitationModal({
  book,
  onClose,
}: {
  book: BookTitle | null;
  onClose: () => void;
}) {
  const { pushToast } = useERP();

  if (!book) return null;

  const apa = `${book.author} (${book.edition}). ${book.title}. ${book.publisher}. ISBN ${book.isbn}.`;
  const ieee = `${book.author}, "${book.title}," ${book.edition}, ${book.publisher}, 2026.`;
  const bibKey = book.id.toLowerCase().replace(/[^a-z0-9]/g, '');
  const bibtex = `@book{${bibKey},\n  author = {${book.author}},\n  title = {${book.title}},\n  edition = {${book.edition}},\n  publisher = {${book.publisher}},\n  isbn = {${book.isbn}},\n  year = {2026}\n}`;

  const copyFormat = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    pushToast({
      title: `${label} Citation Copied`,
      description: `Copied ${book.title} citation to clipboard.`,
      tone: 'success',
    });
  };

  return (
    <Modal open={!!book} onClose={onClose} title="Smart Academic Citation Generator" subtitle={book.title}>
      <div className="space-y-3 text-xs">
        {[
          { label: 'APA 7th Edition', text: apa },
          { label: 'IEEE Format', text: ieee },
          { label: 'BibTeX', text: bibtex },
        ].map((fmt) => (
          <div key={fmt.label} className="rounded-xl border border-edge bg-subtle/50 p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-accent-primary">
                {fmt.label}
              </span>
              <button
                type="button"
                onClick={() => copyFormat(fmt.label, fmt.text)}
                className="btn-erp-secondary px-2 py-0.5 text-[10px]"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-ink-primary">
              {fmt.text}
            </pre>
          </div>
        ))}
      </div>
    </Modal>
  );
}
