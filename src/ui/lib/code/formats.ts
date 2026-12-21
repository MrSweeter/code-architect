import type { UpgradeId } from '../../../core/types';
import { applyCase } from './naming';
import { line } from './syntax';
import type { CommentStyle, Line, TokenProfile } from './types';

/**
 * Files that are not code: manifests and data. Each is described once as a neutral document of sections
 * and entries, then written in the format its file name calls for (TOML, XML, a Makefile...).
 */

export type ManifestValue = string | number;

export interface ManifestEntry {
    key: string;
    value: ManifestValue;
    /** Instruction that changes this entry, to highlight it when bought. */
    upgrade?: UpgradeId;
}

/** Sections of the manifest, then of the live data file. */
export type SectionKind = 'project' | 'skills' | 'gameData' | 'run' | 'resources' | 'stats' | 'alerts';

export interface ManifestSection {
    kind: SectionKind;
    comment: string;
    entries: ManifestEntry[];
}

export interface ManifestDoc {
    title: string;
    comment: string;
    /** Comment of a section without entries. */
    none: string;
    /** Run clock (`00:12:34`) that log lines are stamped with. */
    clock?: string;
    sections: ManifestSection[];
}

export interface FileFormat {
    profile: TokenProfile;
    write: (doc: ManifestDoc) => Line[];
}

const words = (key: string): string =>
    key
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/_/g, ' ')
        .toLowerCase();
const upper = (key: string): string => applyCase(words(key), 'upper');
const kebab = (key: string): string => applyCase(words(key), 'kebab');
const camel = (key: string): string => applyCase(words(key), 'camel');
const pascal = (key: string): string => applyCase(words(key), 'pascal');
const quoted = (value: ManifestValue): string => (typeof value === 'number' ? String(value) : `"${value}"`);
/** JSON has no NaN nor Infinity: a value gone wrong must not make the whole file unreadable. */
const jsonValue = (value: ManifestValue): string =>
    typeof value === 'number' && !Number.isFinite(value) ? 'null' : quoted(value);
const keywordSet = (text: string): ReadonlySet<string> => new Set(text.split(/\s+/).filter(Boolean));

//#region Line templates

interface Template {
    comment: CommentStyle;
    keywords?: string;
    /** Lines that must open the file, before its comment (`<?xml ?>`, a JCL JOB card). */
    prolog?: (doc: ManifestDoc) => Line[];
    head?: (doc: ManifestDoc) => Line[];
    /** Lines opening a section, after its comment. */
    open?: (section: ManifestSection) => string[];
    /** One entry; `index` counts the entries of the whole file, for dump addresses. */
    entry: (entry: ManifestEntry, section: ManifestSection, index: number, doc: ManifestDoc) => string | string[];
    close?: (section: ManifestSection) => string[];
    /** Indent of the sections inside a root element (XML, `defsystem`). */
    depth?: number;
    /** Entries sit one level inside the lines that open their section. */
    nested?: boolean | ((section: ManifestSection) => boolean);
    tail?: (doc: ManifestDoc) => Line[];
}

function commentLine(style: CommentStyle, text: string, indent = 0): Line {
    const open = typeof style.open === 'string' ? style.open : style.open.en;
    return line(`${open} ${text}${style.close ? ` ${style.close}` : ''}`, indent);
}

function fromTemplate(id: string, t: Template): FileFormat {
    return {
        profile: { id: `format:${id}`, comment: t.comment, keywords: keywordSet(t.keywords ?? '') },
        write: (doc) => {
            const depth = t.depth ?? 0;
            let index = 0;
            const out: Line[] = [
                ...(t.prolog?.(doc) ?? []),
                commentLine(t.comment, doc.comment),
                ...(t.head?.(doc) ?? []),
            ];
            for (const section of doc.sections) {
                const nested = typeof t.nested === 'function' ? t.nested(section) : Boolean(t.nested);
                out.push(line('', 0), commentLine(t.comment, section.comment, depth));
                if (section.entries.length === 0) {
                    out.push(commentLine(t.comment, doc.none, depth));
                    continue;
                }
                out.push(...(t.open?.(section) ?? []).map((text) => line(text, depth)));
                for (const entry of section.entries) {
                    for (const text of [t.entry(entry, section, index++, doc)].flat()) {
                        out.push({
                            ...line(text, depth + (nested ? 1 : 0)),
                            ...(entry.upgrade && { upgrade: entry.upgrade }),
                        });
                    }
                }
                out.push(...(t.close?.(section) ?? []).map((text) => line(text, depth)));
            }
            return [...out, ...(t.tail?.(doc) ?? [])];
        },
    };
}

const project = (doc: ManifestDoc, key: string): ManifestValue | undefined =>
    doc.sections.find((section) => section.kind === 'project')?.entries.find((entry) => entry.key === key)?.value;

/** A skill as a dependency, a setting as a comment: for files that only list packages. */
const dependencyList =
    (dependency: (entry: ManifestEntry) => string, open: string) =>
    (entry: ManifestEntry, section: ManifestSection): string =>
        section.kind === 'skills' ? dependency(entry) : `${open} ${entry.key}: ${entry.value}`;

const make = fromTemplate('make', {
    comment: { open: '#' },
    entry: (entry) => `${upper(entry.key)} = ${entry.value}`,
    tail: () => [line(''), line('run: main'), line('./main', 1)],
});

const jcl = fromTemplate('jcl', {
    comment: { open: '//*' },
    keywords: 'JOB SET EXEC PGM',
    prolog: (doc) => [line(`//ARCHITCT JOB (${project(doc, 'version')}),'${doc.title.toUpperCase()}'`)],
    entry: (entry) => `// SET ${upper(entry.key)}=${entry.value}`,
    tail: () => [line(''), line('//RUN EXEC PGM=MAIN')],
});

/** CONFIG.SYS of DOS 6, whose bracketed blocks name a boot menu choice. */
const configSys = fromTemplate('config-sys', {
    comment: { open: 'REM' },
    keywords: 'REM',
    open: (section) => [`[${upper(section.kind)}]`],
    entry: (entry) => `${upper(entry.key)}=${entry.value}`,
});

const linkConfig = fromTemplate('link-cfg', {
    comment: { open: ';' },
    open: (section) => [`[${upper(section.kind)}]`],
    entry: (entry) => `${upper(entry.key)} = ${entry.value}`,
});

const css = fromTemplate('css', {
    comment: { open: '/*', close: '*/' },
    open: (section) => [`.${kebab(section.kind)} {`],
    entry: (entry) => `--${kebab(entry.key)}: ${quoted(entry.value)};`,
    close: () => ['}'],
    nested: true,
});

const htaccess = fromTemplate('htaccess', {
    comment: { open: '#' },
    keywords: 'Options AddHandler SetEnv',
    head: () => [line('Options +ExecCGI'), line('AddHandler cgi-script .cgi .pl')],
    entry: (entry) => `SetEnv ${upper(entry.key)} ${entry.value}`,
});

const requirements = fromTemplate('requirements', {
    comment: { open: '#' },
    entry: dependencyList((entry) => `${kebab(entry.key)}==${entry.value}`, '#'),
});

const gemfile = fromTemplate('gemfile', {
    comment: { open: '#' },
    keywords: 'source gem',
    head: () => [line('source "https://rubygems.org"')],
    entry: dependencyList((entry) => `gem "${entry.key}", "${entry.value}"`, '#'),
});

const goMod = fromTemplate('go-mod', {
    comment: { open: '//' },
    keywords: 'module go require',
    head: (doc) => [line(`module ${doc.title}`), line(''), line('go 1.22')],
    open: (section) => (section.kind === 'skills' ? ['require ('] : []),
    entry: dependencyList((entry) => `architect/${kebab(entry.key)} v${entry.value}.0.0`, '//'),
    close: (section) => (section.kind === 'skills' ? [')'] : []),
    nested: (section) => section.kind === 'skills',
});

const sbt = fromTemplate('sbt', {
    comment: { open: '//' },
    keywords: 'val libraryDependencies ThisBuild',
    entry: (entry, section) => {
        switch (section.kind) {
            case 'skills':
                return `libraryDependencies += "architect" %% "${kebab(entry.key)}" % "${entry.value}"`;
            case 'project':
                return `ThisBuild / ${camel(entry.key)} := ${quoted(entry.value)}`;
            default:
                return `val ${camel(entry.key)} = ${entry.value}`;
        }
    },
});

const TOML_TABLES: Partial<Record<SectionKind, string>> = {
    project: 'package',
    skills: 'dependencies',
    gameData: 'game-data',
};

const toml = fromTemplate('toml', {
    comment: { open: '#' },
    open: (section) => [`[${TOML_TABLES[section.kind] ?? kebab(section.kind)}]`],
    // Cargo dependencies are version strings.
    entry: (entry, section) => `${entry.key} = ${section.kind === 'skills' ? `"${entry.value}"` : quoted(entry.value)}`,
});

const yaml = fromTemplate('yaml', {
    comment: { open: '#' },
    open: (section) => [`${section.kind}:`],
    entry: (entry) => `${entry.key}: ${entry.value}`,
    nested: true,
});

/** An ASDF system definition: the skills are its dependencies, the constants its properties. */
const asd = fromTemplate('asd', {
    comment: { open: ';;' },
    keywords: 'defsystem',
    head: (doc) => [line(`(defsystem "${doc.title}"`)],
    open: (section) => {
        switch (section.kind) {
            case 'skills':
                return [':depends-on ('];
            case 'gameData':
                return [':properties ('];
            default:
                return [];
        }
    },
    entry: (entry, section) =>
        section.kind === 'skills'
            ? `(:version "${kebab(entry.key)}" "${entry.value}")`
            : `:${kebab(entry.key)} ${quoted(entry.value)}`,
    close: (section) => (section.kind === 'project' ? [] : [')']),
    depth: 1,
    nested: (section) => section.kind !== 'project',
    tail: () => [line(')')],
});

const xmlComment: CommentStyle = { open: '<!--', close: '-->' };

const antBuild = fromTemplate('ant', {
    comment: xmlComment,
    keywords: 'project property',
    prolog: () => [line('<?xml version="1.0"?>')],
    head: (doc) => [line(`<project name="${doc.title}" default="run">`)],
    entry: (entry, section) => `<property name="${section.kind}.${entry.key}" value="${entry.value}"/>`,
    depth: 1,
    tail: () => [line('</project>')],
});

/** An SDK-style .NET project: the skills as package references, the rest as properties. */
const msbuild = (sdk: string) =>
    fromTemplate(`msbuild:${sdk}`, {
        comment: xmlComment,
        keywords: 'Project PropertyGroup ItemGroup PackageReference',
        head: () => [line(`<Project Sdk="${sdk}">`)],
        open: (section) => [section.kind === 'skills' ? '<ItemGroup>' : '<PropertyGroup>'],
        entry: (entry, section) =>
            section.kind === 'skills'
                ? `<PackageReference Include="${pascal(entry.key)}" Version="${entry.value}" />`
                : `<${pascal(entry.key)}>${entry.value}</${pascal(entry.key)}>`,
        close: (section) => [section.kind === 'skills' ? '</ItemGroup>' : '</PropertyGroup>'],
        depth: 1,
        nested: true,
        tail: () => [line('</Project>')],
    });

//#endregion
//#region Live data

const clockOf = (doc: ManifestDoc): string => doc.clock ?? '00:00:00';
const hex = (value: number, digits: number): string =>
    Math.floor(Math.abs(value)).toString(16).toUpperCase().padStart(digits, '0');

/** A core dump of the 1970s: an address, then the variable at it. */
const coreDump = fromTemplate('core-dump', {
    comment: { open: '#' },
    entry: (entry, _section, index) => `0x${hex(0x1000 + index * 8, 4)}  ${entry.key} = ${entry.value}`,
});

/** A mainframe print listing: names padded to a column, as the line printer laid them out. */
const sysout = fromTemplate('sysout', {
    comment: { open: '*' },
    open: (section) => [`1 ${upper(section.kind)}`],
    entry: (entry) => `0 ${upper(entry.key).padEnd(22, ' ')}${entry.value}`,
});

const basicData = fromTemplate('basic-data', {
    comment: { open: 'REM' },
    keywords: 'REM DATA',
    entry: (entry) => `DATA "${upper(entry.key)}", ${quoted(entry.value)}`,
});

/** 6502 memory from $0400, the screen page POKE writes to: two bytes per value, its name as a comment. */
const memDump = fromTemplate('mem-dump', {
    comment: { open: ';' },
    entry: (entry, _section, index) =>
        typeof entry.value === 'number'
            ? `$${hex(0x0400 + index * 2, 4)}: ${hex(entry.value, 4)} ; ${upper(entry.key)}`
            : `$${hex(0x0400 + index * 2, 4)}: ${entry.value} ; ${upper(entry.key)}`,
});

const guestbook = fromTemplate('guestbook', {
    comment: { open: '*' },
    open: (section) => [`~~~ ${section.kind} ~~~`],
    entry: (entry) => `${entry.key} ${'.'.repeat(Math.max(2, 24 - entry.key.length))} ${entry.value}`,
});

const accessLog = fromTemplate('access-log', {
    comment: { open: '#' },
    keywords: 'GET',
    entry: (entry, section, _index, doc) =>
        `127.0.0.1 - - [${clockOf(doc)}] "GET /cgi-bin/form.pl?${section.kind}.${entry.key}=${entry.value} HTTP/1.0" 200`,
});

/** An application log, one line per value at the run clock. */
const appLog = (level: string) =>
    fromTemplate(`log:${level}`, {
        comment: { open: '#' },
        keywords: `${level} WARN`,
        entry: (entry, section, _index, doc) =>
            `[${clockOf(doc)}] ${section.kind === 'alerts' ? 'WARN' : level} ${section.kind}.${entry.key}=${entry.value}`,
    });

const csv = fromTemplate('csv', {
    comment: { open: '#' },
    head: () => [line('section,key,value')],
    entry: (entry, section) => `${section.kind},${entry.key},${entry.value}`,
});

/** Prometheus exposition: each section is a label, each key a gauge. */
const prometheus = fromTemplate('prometheus', {
    comment: { open: '#' },
    entry: (entry, section) =>
        typeof entry.value === 'number'
            ? `architect_${entry.key}{section="${section.kind}"} ${entry.value}`
            : `architect_${entry.key}_info{section="${section.kind}",value="${entry.value}"} 1`,
});

const markdown = fromTemplate('markdown', {
    comment: { open: '<!--', close: '-->' },
    open: (section) => [`## ${section.kind}`],
    entry: (entry) => `- **${entry.key}**: ${entry.value}`,
});

/** FASTA: each value written as bases, two per character, so the data reads as a genome. */
const BASES = 'ACGT';
const sequence = (value: ManifestValue): string =>
    [...String(value)]
        .map((char) => {
            const code = char.charCodeAt(0) % 16;
            return `${BASES[code >> 2]}${BASES[code & 3]}`;
        })
        .join('');

const fasta = fromTemplate('fasta', {
    // The old FASTA comment marker, still read by most tools.
    comment: { open: ';' },
    entry: (entry) => [`>${entry.key} ${entry.value}`, sequence(entry.value)],
});

const repl = fromTemplate('repl', {
    comment: { open: ';' },
    keywords: 'CL-USER',
    entry: (entry) => [`CL-USER> *${kebab(entry.key)}*`, quoted(entry.value)],
});

//#endregion
//#region JSON

/** JSON has no comments: the file's own goes under `$comment`, as JSON Schema does; sections lose theirs. */
const json: FileFormat = {
    profile: { id: 'format:json', comment: { open: '//' }, keywords: keywordSet('true false null') },
    write: (doc) => {
        const out: Line[] = [line('{'), line(`"$comment": "${doc.comment}",`, 1)];
        for (const [index, section] of doc.sections.entries()) {
            const last = index === doc.sections.length - 1;
            if (section.entries.length === 0) {
                out.push(line(`"${section.kind}": {}${last ? '' : ','}`, 1));
                continue;
            }
            out.push(line(`"${section.kind}": {`, 1));
            for (const [position, entry] of section.entries.entries()) {
                const comma = position === section.entries.length - 1 ? '' : ',';
                out.push({
                    ...line(`"${entry.key}": ${jsonValue(entry.value)}${comma}`, 2),
                    ...(entry.upgrade && { upgrade: entry.upgrade }),
                });
            }
            out.push(line(`}${last ? '' : ','}`, 1));
        }
        return [...out, line('}')];
    },
};

/** JSON Lines: one object per value, so a stream of events can be appended to. */
const jsonLines: FileFormat = {
    profile: { id: 'format:jsonl', comment: { open: '//' }, keywords: keywordSet('true false null') },
    write: (doc) => [
        line(`{"$comment": "${doc.comment}"}`),
        ...doc.sections.flatMap((section) =>
            section.entries.map((entry) => ({
                ...line(
                    `{"t": "${clockOf(doc)}", "section": "${section.kind}", "${entry.key}": ${jsonValue(entry.value)}}`,
                ),
                ...(entry.upgrade && { upgrade: entry.upgrade }),
            })),
        ),
    ],
};

//#endregion

/** The format of each manifest and data file of the code languages, by file name. */
export const FORMATS: Readonly<Record<string, FileFormat>> = {
    Makefile: make,
    'JOB.JCL': jcl,
    'CONFIG.SYS': configSys,
    'LINK.CFG': linkConfig,
    'style.css': css,
    '.htaccess': htaccess,
    'build.xml': antBuild,
    'App.csproj': msbuild('Microsoft.NET.Sdk'),
    'requirements.txt': requirements,
    Gemfile: gemfile,
    'go.mod': goMod,
    'build.sbt': sbt,
    'settings.yml': yaml,
    'Cargo.toml': toml,
    'backend.json': json,
    'project.qsproj': msbuild('Microsoft.Quantum.Sdk'),
    'organism.yml': yaml,
    'body.syn.json': json,
    'gameData.json': json,
    'system.asd': asd,
    'core.dump': coreDump,
    'SYSOUT.LST': sysout,
    'SCORES.DAT': basicData,
    'MEMDUMP.HEX': memDump,
    'guestbook.txt': guestbook,
    'access.log': accessLog,
    'app.log': appLog('INFO'),
    'trace.log': appLog('TRACE'),
    'stats.csv': csv,
    'production.log': appLog('INFO'),
    'metrics.prom': prometheus,
    'events.jsonl': jsonLines,
    'transcript.md': markdown,
    'telemetry.json': json,
    'shots.csv': csv,
    'results.json': json,
    'sequence.fasta': fasta,
    'dreams.log': appLog('DREAM'),
    'repl.log': repl,
};
