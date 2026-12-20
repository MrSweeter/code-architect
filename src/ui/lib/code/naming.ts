export type NamingCase = 'snake' | 'camel' | 'pascal' | 'upper' | 'kebab' | 'lower' | 'words';

/** Writes a name given as plain words (`lucky chance`) in a language's naming case. */
export function applyCase(words: string, naming: NamingCase): string {
    const parts = words.split(/\s+/).filter(Boolean);
    const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
    switch (naming) {
        case 'snake':
            return parts.join('_');
        case 'upper':
            return parts.join('_').toUpperCase();
        case 'kebab':
            return parts.join('-');
        case 'lower':
            return parts.join('');
        case 'words':
            return parts.join(' ');
        case 'pascal':
            return parts.map(capital).join('');
        case 'camel':
            return parts.map((word, index) => (index === 0 ? word : capital(word))).join('');
    }
}
