import Fuse from 'fuse.js';

function normalizeText(value) {
    if (value == null) return '';
    return String(value).trim().toLowerCase();
}

function flattenValue(value) {
    if (value == null) return [];
    if (Array.isArray(value)) {
        return value.flatMap(flattenValue);
    }
    if (typeof value === 'object') {
        return Object.values(value).flatMap(flattenValue);
    }
    const normalized = normalizeText(value);
    return normalized ? [normalized] : [];
}

function getPathValue(item, path) {
    if (!path) return undefined;
    if (typeof path === 'function') return path(item);
    return String(path)
        .split('.')
        .reduce((current, part) => (current == null ? undefined : current[part]), item);
}

function buildSearchText(item, keys) {
    return keys
        .flatMap((key) => flattenValue(getPathValue(item, key)))
        .join(' ')
        .trim();
}

export function fuzzyFilter(items, query, options = {}) {
    const {
        keys = [],
        threshold = 0.38,
        minMatchCharLength = 2,
        shouldSort = true,
    } = options;

    const normalizedQuery = normalizeText(query);
    if (!normalizedQuery) return items;
    if (!Array.isArray(items) || items.length === 0 || keys.length === 0) return [];

    const normalizedItems = items.map((item) => ({
        item,
        __searchText: buildSearchText(item, keys),
    }));

    const directMatches = normalizedItems.filter(({ __searchText }) =>
        __searchText.includes(normalizedQuery)
    );

    if (directMatches.length > 0) {
        return directMatches.map(({ item }) => item);
    }

    const fuse = new Fuse(normalizedItems, {
        includeScore: true,
        shouldSort,
        threshold,
        minMatchCharLength,
        ignoreLocation: true,
        keys: ['__searchText'],
    });

    return fuse.search(normalizedQuery).map(({ item }) => item.item);
}

export function normalizeQuery(value) {
    return normalizeText(value);
}
