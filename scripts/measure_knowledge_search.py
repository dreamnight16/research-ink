"""Measure the local Chroma knowledge search on a synthetic corpus.

This is a reproducibility tool for the numbers quoted in the README, not a
quality benchmark for real literature: production installs have no ingestion
path that writes papers into Chroma, so a real-corpus measurement is not
possible yet. It measures retrieval plumbing, title self-retrieval, warm query
latency and the empty-collection case on generated title+abstract documents.

Usage:
    python scripts/measure_knowledge_search.py --docs 200 --queries 8 --k 5

Writes nothing outside a TemporaryDirectory and needs no network access
(the Chroma default embedding model must already be cached locally).
"""

from __future__ import annotations

import argparse
import json
import random
import statistics
import sys
import tempfile
import time
from pathlib import Path

# Running this file directly puts scripts/ on sys.path; add the repo root so the
# measurement uses the checked-out backend rather than an installed copy.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.core.storage import Storage

TOPICS = [
    "graph neural networks",
    "diffusion models",
    "reinforcement learning",
    "federated learning",
    "retrieval augmentation",
    "causal inference",
    "protein folding",
    "speech recognition",
    "time series forecasting",
    "quantum simulation",
]
DOMAINS = ["materials", "vision", "language", "biology", "climate", "robotics"]
ADJECTIVES = ["Sparse", "Robust", "Efficient", "Contrastive", "Hierarchical", "Adaptive"]


def build_corpus(size: int, rng: random.Random) -> list[dict[str, str]]:
    docs: list[dict[str, str]] = []
    for i in range(size):
        topic = rng.choice(TOPICS)
        domain = rng.choice(DOMAINS)
        adjective = rng.choice(ADJECTIVES)
        marker = f"RSK{i:04d}"
        title = f"{adjective} {topic} for {domain} ({marker})"
        abstract = (
            f"We study {topic} in the context of {domain}. "
            f"The proposed method is evaluated on three benchmarks and compared "
            f"with strong baselines. Identifier: {marker}."
        )
        docs.append({"id": f"doc-{i:04d}", "title": title, "abstract": abstract})
    return docs


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    index = min(len(ordered) - 1, max(0, round((len(ordered) - 1) * p)))
    return ordered[index]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--docs", type=int, default=200)
    parser.add_argument("--queries", type=int, default=8)
    parser.add_argument("--k", type=int, default=5)
    parser.add_argument("--seed", type=int, default=20261206)
    args = parser.parse_args()

    rng = random.Random(args.seed)
    docs = build_corpus(args.docs, rng)
    documents = [f"{d['title']}\n{d['abstract']}" for d in docs]
    sample = rng.sample(docs, min(args.queries, len(docs)))

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        storage = Storage(Path(tmp))
        try:
            collection = storage.chroma_collection("knowledge_measure")
            started = time.perf_counter()
            collection.add(
                ids=[d["id"] for d in docs],
                documents=documents,
                metadatas=[{"title": d["title"]} for d in docs],
            )
            index_ms = (time.perf_counter() - started) * 1000

            warm: list[float] = []
            cold_ms = 0.0
            hit_at_1 = 0
            hit_at_k = 0
            for position, doc in enumerate(sample):
                started = time.perf_counter()
                result = collection.query(query_texts=[doc["title"]], n_results=args.k)
                elapsed_ms = (time.perf_counter() - started) * 1000
                if position == 0:
                    cold_ms = elapsed_ms
                else:
                    warm.append(elapsed_ms)
                ids = result["ids"][0]
                if ids and ids[0] == doc["id"]:
                    hit_at_1 += 1
                if doc["id"] in ids:
                    hit_at_k += 1

            empty = storage.chroma_collection("knowledge_measure_empty")
            started = time.perf_counter()
            empty_result = empty.query(query_texts=["anything"], n_results=args.k)
            empty_ms = (time.perf_counter() - started) * 1000

            report = {
                "measured_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
                "python": __import__("sys").version.split()[0],
                "chroma_default_embedding": True,
                "documents": args.docs,
                "queries": len(sample),
                "k": args.k,
                "index_ms": round(index_ms, 1),
                "cold_query_ms": round(cold_ms, 1),
                "warm_query_ms_p50": round(statistics.median(warm), 1) if warm else 0.0,
                "warm_query_ms_p95": round(percentile(warm, 0.95), 1),
                "title_self_retrieval_at_1": f"{hit_at_1}/{len(sample)}",
                "title_self_retrieval_at_k": f"{hit_at_k}/{len(sample)}",
                "empty_collection_returned": len(empty_result["ids"][0]),
                "empty_collection_query_ms": round(empty_ms, 1),
                "scope_note": (
                    "Synthetic title+abstract corpus; measures retrieval plumbing and "
                    "latency only. No production ingestion path writes papers into Chroma, "
                    "so real-corpus retrieval quality is not covered."
                ),
            }
        finally:
            storage.close()

    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
