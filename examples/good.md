# File upload API contract

The API supports proxied multipart uploads and direct signed URL uploads. All uploads require authorization and are private by default until access permissions are changed.

## Upload endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/v1/files/upload` | Proxied multipart file upload. |
| POST | `/v1/files/direct-upload-url` | Create a signed URL for direct upload. |
| PUT | signed URL | Upload bytes directly to storage. |
| GET | `/v1/files/{file_id}` | Check processing status and metadata. |

## Multipart contract

Multipart uploads must use `multipart/form-data`; clients should let their HTTP library generate the boundary. The file field name is `file`. Optional form field metadata includes `filename`, `description`, `alt_text`, and `tags`.

```bash
curl -X POST 'https://api.example.com/v1/files/upload' \
  -H 'Authorization: Bearer TOKEN' \
  -F 'file=@invoice.pdf;type=application/pdf' \
  -F 'filename=invoice.pdf' \
  -F 'description=June invoice' \
  -F 'tags[]=billing' \
  -F 'tags[]=pdf'
```

## Size limits and MIME validation

Max file size is 25 MB for Free, 250 MB for Pro, and 5 GB for Enterprise direct upload. Proxied multipart payloads larger than 50 MB return `413 Payload Too Large`. Allowed MIME types are `image/png`, `image/jpeg`, `application/pdf`, and `text/csv`. File extensions must match the MIME allowlist. The service validates magic bytes and performs content sniffing instead of trusting only the declared Content-Type.

## Security scanning

Every file is scanned for virus and malware signatures. Suspicious files are quarantined and remain in `pending` or `failed` status until reviewed. Dangerous active content may be sanitized or rejected. Scan failures do not expose a public download URL.

## Async processing and response contract

Uploads return a file response with `file_id`, `status`, `checksum`, `sha256`, `created_at`, and a private `download_url` when available. Image thumbnails, CSV parsing, and malware scanning can run asynchronously. Poll `GET /v1/files/{file_id}` or subscribe to the `file.processed` webhook.

```json
{
  "file_id": "file_123",
  "status": "processing",
  "filename": "invoice.pdf",
  "mime_type": "application/pdf",
  "size_bytes": 48392,
  "checksum": "sha256:abc123",
  "sha256": "abc123",
  "created_at": "2026-06-29T09:00:00Z",
  "download_url": null
}
```

## Direct signed URL uploads

For large files, create a presigned signed URL. The signed URL expires after 15 minutes. Use `PUT` with the exact `Content-Type` returned by the API, then call the completion endpoint so processing can begin.

```bash
curl -X PUT 'https://storage.example.com/signed/file_123?signature=abc' \
  -H 'Content-Type: application/pdf' \
  --data-binary '@invoice.pdf'
```

## Errors

```json
{
  "error": {
    "code": "invalid_file",
    "message": "Unsupported MIME type",
    "details": [
      { "field": "file", "reason": "unsupported media type", "allowed": ["image/png", "image/jpeg", "application/pdf", "text/csv"] },
      { "field": "file", "reason": "too large", "status": 413 },
      { "field": "file", "reason": "malware scan failed" }
    ]
  }
}
```

Unsupported MIME types return `415`. Validation failures return `422`. Upload quota or rate limit failures return `429` with `Retry-After`.

## Retention and access control

Files expire after the configured retention period unless attached to a resource. Private files require permission checks for every download. Public files must be explicitly published. Deleting a file revokes future signed URLs.
