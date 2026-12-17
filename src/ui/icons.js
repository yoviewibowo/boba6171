// Custom rounded SVG icon set with Brown Sugar Boba & Tapioca Pearl motifs

export function bobaCupLogoSvg(size = 32) {
  return `
    <svg class="boba-logo-svg" width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M21 4L18.8 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M21 4L25 2.5" stroke="#F6C87E" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M9 12C9 9.5 13 8 18 8C23 8 27 9.5 27 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <path d="M7.5 12H28.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M9.5 12L11.4 29.2C11.6 30.8 12.9 32 14.5 32H21.5C23.1 32 24.4 30.8 24.6 29.2L26.5 12" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="rgba(255,248,236,0.16)"/>
      <path d="M10.5 19.5C12.8 18.2 15.2 20.8 18 19.5C20.8 18.2 23.2 20.6 25.5 19.3" stroke="#F6C87E" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="14.5" cy="27.2" r="1.9" fill="#F6C87E"/>
      <circle cx="18.3" cy="28.3" r="1.9" fill="currentColor"/>
      <circle cx="21.7" cy="26.8" r="1.8" fill="#F6C87E"/>
      <circle cx="16.4" cy="24.2" r="1.4" fill="currentColor" opacity="0.75"/>
    </svg>
  `.trim();
}

export function iconSvg(name, size = 16, extraClass = '') {
  const cls = extraClass ? `app-icon ${extraClass}` : 'app-icon';
  const open = `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;

  const bodies = {
    dashboard: `
      <path d="M7 9h10l-1.2 10.2a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8L7 9Z"/>
      <path d="M6 9c0-2 2.7-3.5 6-3.5s6 1.5 6 3.5"/>
      <path d="M14.5 2.8 12.8 9"/>
      <circle cx="10.8" cy="17.2" r="1.2" fill="currentColor" stroke="none"/>
      <circle cx="14" cy="17.8" r="1.2" fill="currentColor" stroke="none"/>
      <circle cx="12.5" cy="14.5" r="1" fill="currentColor" stroke="none"/>
    `,
    matrix: `
      <rect x="3.5" y="4" width="7" height="7" rx="2"/>
      <rect x="13.5" y="4" width="7" height="7" rx="2"/>
      <rect x="3.5" y="13.5" width="7" height="7" rx="2"/>
      <circle cx="17" cy="17" r="3.4"/>
      <circle cx="17" cy="17" r="1.2" fill="currentColor" stroke="none"/>
    `,
    workbench: `
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
      <rect x="9" y="3" width="6" height="4" rx="1.5"/>
      <path d="m9 14.5 2 2 4.5-4.5"/>
      <circle cx="17" cy="18" r="1.2" fill="currentColor" stroke="none"/>
    `,
    logs: `
      <path d="M7 3.5h10a2 2 0 0 1 2 2v15l-2.3-1.4-2.3 1.4-2.4-1.4-2.4 1.4L7.3 19.1 5 20.5v-15a2 2 0 0 1 2-2Z"/>
      <path d="M9 8.5h6"/>
      <path d="M9 12.5h6"/>
      <circle cx="9.5" cy="16" r="1" fill="currentColor" stroke="none"/>
      <path d="M12.5 16h2.5"/>
    `,
    admin: `
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
    `,
    cup: `
      <path d="M7.5 8.5h9l-1 10.5a2 2 0 0 1-2 1.8h-3a2 2 0 0 1-2-1.8l-1-10.5Z"/>
      <path d="M6.5 8.5h11"/>
      <path d="M14.2 3 12.8 8.5"/>
      <circle cx="10.8" cy="17" r="1.15" fill="currentColor" stroke="none"/>
      <circle cx="13.5" cy="17.4" r="1.15" fill="currentColor" stroke="none"/>
      <circle cx="12.2" cy="14.5" r="1" fill="currentColor" stroke="none"/>
    `,
    receive: `
      <path d="M12 4v10"/>
      <path d="m8.5 10.5 3.5 3.5 3.5-3.5"/>
      <path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>
      <circle cx="8" cy="17.5" r="0.9" fill="currentColor" stroke="none"/>
    `,
    handover: `
      <path d="M5 12h13"/>
      <path d="m13 7 5 5-5 5"/>
      <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/>
    `,
    done: `
      <circle cx="12" cy="12" r="9"/>
      <path d="m8.5 12.5 2.4 2.4 4.8-5.2"/>
    `,
    return: `
      <path d="M9 14 4 9l5-5"/>
      <path d="M4 9h10.5a5.5 5.5 0 1 1 0 11H11"/>
    `,
    rollback: `
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
      <path d="M3 3v5h5"/>
    `,
    doc: `
      <path d="M7 3.5h7l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 20.5v-15A1.5 1.5 0 0 1 7 3.5Z"/>
      <path d="M14 3.5v4h4"/>
      <path d="M9 12.5h6"/>
      <path d="M9 16h4"/>
    `,
    alert: `
      <circle cx="12" cy="12" r="9"/>
      <path d="M12 8v4.5"/>
      <circle cx="12" cy="16.2" r="1" fill="currentColor" stroke="none"/>
    `,
    mapPin: `
      <path d="M12 21s-6-5.4-6-10.5a6 6 0 1 1 12 0C18 15.6 12 21 12 21Z"/>
      <circle cx="12" cy="10.5" r="2.2"/>
    `,
    users: `
      <circle cx="9.5" cy="8.5" r="3"/>
      <path d="M4 19.5a5.5 5.5 0 0 1 11 0"/>
      <circle cx="16.8" cy="9.5" r="2.2"/>
      <path d="M16.5 14a4.5 4.5 0 0 1 4 4.5"/>
    `,
    download: `
      <path d="M12 4v11"/>
      <path d="m7.5 11.5 4.5 4.5 4.5-4.5"/>
      <path d="M5 19.5h14"/>
    `,
    printer: `
      <path d="M7 9V4h10v5"/>
      <rect x="4" y="9" width="16" height="8" rx="2"/>
      <path d="M7 15h10v5H7z"/>
      <circle cx="17" cy="12" r="0.8" fill="currentColor" stroke="none"/>
    `,
    sparkle: `
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>
      <circle cx="18.5" cy="17.5" r="1.2" fill="currentColor" stroke="none"/>
    `,
    close: `
      <path d="M6 6l12 12"/>
      <path d="M18 6l-12 12"/>
    `,
    refresh: `
      <path d="M21 12a9 9 0 0 0-15.4-6.4L3 8"/>
      <path d="M3 3v5h5"/>
      <path d="M3 12a9 9 0 0 0 15.4 6.4L21 16"/>
      <path d="M16 16h5v5"/>
    `,
    key: `
      <circle cx="8.5" cy="14.5" r="4"/>
      <path d="M11.5 11.5 19.5 3.5"/>
      <path d="m17 6 2 2"/>
      <path d="m14.5 8.5 2 2"/>
    `,
    clock: `
      <circle cx="12" cy="12" r="9"/>
      <path d="M12 7v5l3 2"/>
    `
  };

  return `${open}${bodies[name] || bodies.cup}</svg>`;
}
