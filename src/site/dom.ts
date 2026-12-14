// Tiny DOM helpers for the website pages. User text always goes in as text
// nodes (never innerHTML).

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined | EventListener>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
      else if (k === 'class') e.className = String(v);
      else if (k === 'text') e.textContent = String(v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, String(v));
    }
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    e.append(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return e;
}

export function $(sel: string, root: ParentNode = document): HTMLElement {
  const e = root.querySelector<HTMLElement>(sel);
  if (!e) throw new Error(`Missing element ${sel}`);
  return e;
}

let toastTimer = 0;

/** A short message at the bottom of the screen, read out by screen readers. */
export function toast(message: string, kind: 'ok' | 'error' = 'ok'): void {
  let t = document.querySelector<HTMLElement>('.toast-site');
  if (!t) {
    t = h('div', { class: 'toast-site', role: 'status', 'aria-live': 'polite' });
    document.body.append(t);
  }
  t.textContent = message;
  t.dataset.kind = kind;
  t.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t!.classList.remove('show'), kind === 'error' ? 5200 : 2400);
}

export async function copyText(text: string, input?: HTMLInputElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (input) {
      input.focus();
      input.select();
      try {
        return document.execCommand('copy');
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function debounce<A extends unknown[]>(fn: (...a: A) => void, ms: number): ((...a: A) => void) & { flush(): void } {
  let timer = 0;
  let last: A | null = null;
  const d = (...a: A) => {
    last = a;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      last = null;
      fn(...a);
    }, ms);
  };
  d.flush = () => {
    if (!last) return;
    window.clearTimeout(timer);
    const a = last;
    last = null;
    fn(...a);
  };
  return d;
}
