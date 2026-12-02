---
name: example
description: When and how to use the Example Capability's text analysis tool.
---

# Example Capability

## When to use it
- The user asks how long a piece of text is, or how long it takes to read.
- You need a word count before trimming a draft to a limit.

## How to use it
1. Call `analyze_text` with the full text, not a summary of it.
2. Report the word count and reading time; mention the sentence count only if it matters for the request.

## Limits
- Text is capped at 50,000 characters. Split longer documents and add the counts.
- Reading time assumes 230 words a minute.
