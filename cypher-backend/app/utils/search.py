from __future__ import annotations

from difflib import SequenceMatcher
from typing import Callable, Iterable, TypeVar

T = TypeVar("T")


def normalize_search_query(value: str | None) -> str:
    return " ".join((value or "").strip().lower().split())


def tokenize_search_query(value: str | None) -> list[str]:
    normalized = normalize_search_query(value)
    return [token for token in normalized.split(" ") if token]


def _normalize_candidates(values: Iterable[object]) -> list[str]:
    normalized: list[str] = []
    for value in values:
        if value is None:
            continue
        if isinstance(value, (list, tuple, set)):
            normalized.extend(_normalize_candidates(value))
            continue
        text = normalize_search_query(str(value))
        if text:
            normalized.append(text)
    return normalized


def fuzzy_match_score(query: str | None, values: Iterable[object]) -> float:
    normalized_query = normalize_search_query(query)
    if not normalized_query:
        return 0.0

    tokens = tokenize_search_query(normalized_query)
    candidates = _normalize_candidates(values)
    if not candidates:
        return 0.0

    best_score = 0.0
    for candidate in candidates:
        if normalized_query in candidate:
            return 1.0
        if any(token in candidate for token in tokens):
            best_score = max(best_score, 0.72)

        base_ratio = SequenceMatcher(None, normalized_query, candidate).ratio()
        partial_ratio = max(
            [base_ratio]
            + [SequenceMatcher(None, token, candidate).ratio() for token in tokens]
        )
        contains_bonus = 0.22 if normalized_query in candidate else 0.0
        token_bonus = 0.12 * sum(1 for token in tokens if token in candidate)
        prefix_bonus = 0.08 if candidate.startswith(normalized_query) else 0.0
        best_score = max(best_score, min(partial_ratio + contains_bonus + token_bonus + prefix_bonus, 1.0))
    return best_score


def fuzzy_filter_items(
    items: Iterable[T],
    query: str | None,
    extractor: Callable[[T], Iterable[object]],
    *,
    min_score: float = 0.55,
) -> list[T]:
    normalized_query = normalize_search_query(query)
    if not normalized_query:
        return list(items)

    scored: list[tuple[float, T]] = []
    for item in items:
        score = fuzzy_match_score(normalized_query, extractor(item))
        if score >= min_score:
            scored.append((score, item))

    scored.sort(key=lambda entry: entry[0], reverse=True)
    return [item for _, item in scored]
