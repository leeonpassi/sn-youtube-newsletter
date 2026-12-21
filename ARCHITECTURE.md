# Evidence-linked newsletter editor

The editor helps a platform team decide which videos deserve attention. Enhanced mode uses metadata heuristics. The optional model ranks titles. Neither path verifies spoken claims.

```mermaid
flowchart LR
  A[YouTube metadata] --> B[Editor filters]
  B --> C[Validate IDs and rebuild links]
  C --> D{Opt in?}
  D -->|no| H[Draft]
  D -->|yes| E[Local Ollama]
  E --> F{One to three distinct valid offsets?}
  F -->|yes| G[Resolve source titles and links]
  F -->|no or unavailable| I[First three]
  I --> G
  G --> H
  H --> J[Human review of HTML and Markdown]
```

## Trust and cost boundaries

POST /api/generate-newsletter with ai set to true uses editor-v1. Only the first twelve unique title prefixes (160 characters each) and indexes enter inference. No descriptions, credentials or tool calls. Integer references prevent invented links. Untrusted titles can still influence order. Review metadata, Markdown and CSV in safe viewers before reuse.

The server allows one inference per process, a 15 second deadline, 80 output tokens and 16 KiB response ceiling. Busy requests immediately fall back. Transport and decoding failures suppress calls for 30 seconds. Invalid picks fall back for that request. Inspect editorial.mode, sources and elapsedMs in the response. Disable the checkbox to roll back. The interface is loopback-only, without multi-user authentication or a distributed quota.

## Audit and evaluation

The original web routes accepted filename components and arbitrary video URLs. They now validate categories and IDs and rebuild watch and image addresses. The browser reports failed requests. YouTube calls have timeouts, a 50 item cap and an empty-search exit. Removed unused marked. Node 22 CI exercises configuration, filters, model contract and HTTP draft generation. Real YouTube quota and channel behavior require separate verification.

For a release gate, freeze 30 channel batches and ask two reviewers to label actionable videos independently. Compare precision at three against input order and track invalid references, fallback rate and p95 latency by model version. Require zero invalid references and improved precision before enabling by default. In a two-title synthetic llama3.2 smoke test the generic welcome preceded the implementation tutorial. Connectivity passed, ranking quality remains unproven.
