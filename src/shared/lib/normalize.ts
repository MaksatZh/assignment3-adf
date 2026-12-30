const LETTERS: Record<string, string> = { қ: 'к', ғ: 'г', ұ: 'у', ү: 'у', ө: 'о', ә: 'а', і: 'и', ң: 'н', һ: 'х', ё: 'е' };

/** Приводит казахские буквы к похожим русским, чтобы «акыл» находил «Ақыл» без казахской раскладки. */
export const normalize = (text: string) => text.toLowerCase().trim().replace(/[қғұүөәіңһё]/g, (letter) => LETTERS[letter]);
