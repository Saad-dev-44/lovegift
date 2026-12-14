// Tiny DOM helpers for the game. User text always goes in as text nodes.

export type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    e.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

export function button(cls: string, ...children: Child[]): HTMLButtonElement {
  const b = el('button', cls, ...children);
  b.type = 'button';
  return b;
}

/** Restarts a CSS animation class on an element. */
export function replay(node: Element, cls: string): void {
  node.classList.remove(cls);
  void (node as HTMLElement).offsetWidth;
  node.classList.add(cls);
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A big emoji that suits a this-or-that rival or a "still love me if" ending. */
export function emojiFor(text: string, fallback = '✨'): string {
  const s = text.toLowerCase();
  const table: Array<[RegExp, string]> = [
    [/paris|باريس|trip|travel|رحلة|سفر/, '🗼'],
    [/phone|هاتف|جوال/, '📱'],
    [/pizza|بيتزا/, '🍕'],
    [/sleep|نوم/, '😴'],
    [/million|\$|money|مليون|مال/, '💰'],
    [/mom|أم|cook|طبخ/, '🍲'],
    [/friend|صديق/, '👯'],
    [/worm|دودة/, '🪱'],
    [/bald|أصلع|صلعاء/, '👨‍🦲'],
    [/broke|poor|مفلس/, '💸'],
    [/snor|أشخر/, '🚛'],
    [/cat|قطة/, '🐱'],
    [/teeth|أسنان/, '🦷'],
    [/tiktok|تيك توك|famous|مشهور/, '🤳'],
    [/ex\b|السابق/, '👀'],
  ];
  for (const [re, e] of table) if (re.test(s)) return e;
  return fallback;
}
