# api-file-upload-contract-doctor

A tiny zero-dependency CLI that grades API file upload documentation. It helps teams explain multipart uploads, direct signed URLs, size limits, MIME validation, malware scanning, async processing, error responses, and access control clearly.

## Why people use it

File upload docs should answer:

- Which endpoint uploads files?
- Is upload `multipart/form-data` or direct signed URL?
- What is the file form field name?
- What are the size limits?
- Which MIME types and extensions are allowed?
- Are files virus/malware scanned?
- Is processing async and how do clients check status?
- What errors are returned for large or unsupported files?

`api-file-upload-contract-doctor` turns those into a repeatable score.

## Run

```bash
npx api-file-upload-contract-doctor docs/uploads.md
npx api-file-upload-contract-doctor README.md --min-score 90
npx api-file-upload-contract-doctor docs/uploads.md --json
```

No dependencies. Node.js 18+.

## What it checks

- Upload endpoint paths and methods
- `multipart/form-data`, boundary handling, field names
- Max file size, payload size, `413 Payload Too Large`
- MIME/media type and extension allowlists
- Content sniffing and magic-byte validation
- Virus/malware scanning, quarantine, sanitization
- Metadata fields such as filename, tags, description, alt text
- Async processing, polling, jobs, webhooks, status values
- Signed/presigned/direct upload URLs and expiration
- JSON error shapes for invalid/large/unsupported/scanning failures
- Curl examples for multipart and direct upload
- Response contract with file id, URL, status, checksum, sha256
- Retention, deletion, expiration, public/private access control
- Upload rate limits, quotas, `429`, `Retry-After`

## CLI

```text
api-file-upload-contract-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

Exit codes:

- `0` passes the minimum score
- `1` fails the minimum score
- `2` invalid CLI usage or unreadable file

## Development

```bash
npm test
npm run check
```

## License

MIT
