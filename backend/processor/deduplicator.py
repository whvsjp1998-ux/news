import hashlib
from typing import Optional


class Deduplicator:
    def __init__(self, similarity_threshold: float = 0.85):
        self.similarity_threshold = similarity_threshold

    def compute_fingerprint(self, text: str) -> str:
        text = text.lower().strip()
        text = "".join(c for c in text if c.isalnum() or c.isspace())
        words = text.split()
        if len(words) <= 5:
            return hashlib.md5(text.encode()).hexdigest()

        shingles = set()
        for i in range(len(words) - 4):
            shingle = " ".join(words[i:i + 5])
            shingle_hash = hashlib.md5(shingle.encode()).hexdigest()
            shingles.add(shingle_hash)
        return "|".join(sorted(shingles)[:20])

    def is_duplicate(self, text: str, existing_fingerprints: list[str]) -> bool:
        new_fp = self.compute_fingerprint(text)
        for existing_fp in existing_fingerprints:
            if new_fp == existing_fp:
                return True
        return False

    def compute_checksum(self, content: str) -> str:
        return hashlib.md5(content.encode("utf-8")).hexdigest()


def normalize_text(text: str) -> str:
    import re
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"[\x00-\x1f\x7f-\x9f]", "", text)
    return text.strip()
