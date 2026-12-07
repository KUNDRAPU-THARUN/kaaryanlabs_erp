import React from 'react';
import { useERP } from '@/context/ERPContext';
import { PrivacyFieldKind } from '@/utils/erpHelpers';

/**
 * Displays text that automatically masks sensitive PII or financial data when Privacy Mode is active.
 */
export function MaskedText({
  value,
  kind = 'auto',
  className = '',
}: {
  value: string;
  kind?: PrivacyFieldKind;
  className?: string;
}) {
  const { maskPII, privacyMode } = useERP();
  const display = maskPII(value, kind);
  return (
    <span
      className={className}
      title={privacyMode ? 'Redacted while Privacy Shield is active' : undefined}
    >
      {display}
    </span>
  );
}
