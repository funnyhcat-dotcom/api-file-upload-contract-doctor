const CHECKS = [
  { id: 'upload-endpoints', points: 9, message: 'Documents upload endpoints.', test: t => /(upload|file)/i.test(t) && /(endpoint|route|POST|PUT|\/upload|\/files)/i.test(t) },
  { id: 'multipart', points: 10, message: 'Explains multipart/form-data contract.', test: t => /(multipart\/form-data|multipart|form-data|boundary|file field|field name)/i.test(t) },
  { id: 'size-limits', points: 9, message: 'Documents size limits.', test: t => /(size limit|max file|max size|maximum|MB|GB|bytes|413|Payload Too Large)/i.test(t) },
  { id: 'mime-types', points: 9, message: 'Documents MIME/extension validation.', test: t => /(MIME|content type|media type|extension|allowlist|image\/|application\/pdf|text\/csv)/i.test(t) },
  { id: 'security-scanning', points: 9, message: 'Covers security scanning.', test: t => /(virus|malware|scan|quarantine|sanitize|dangerous|content sniff|magic bytes)/i.test(t) },
  { id: 'metadata', points: 7, message: 'Explains metadata fields.', test: t => /(metadata|filename|description|alt text|tags|custom fields|form field)/i.test(t) },
  { id: 'async-processing', points: 8, message: 'Covers async processing/status.', test: t => /(async|processing|status|pending|processed|failed|job|poll|webhook)/i.test(t) },
  { id: 'signed-url', points: 8, message: 'Mentions signed/direct upload URLs.', test: t => /(signed URL|presigned|pre-signed|direct upload|S3|GCS|PUT URL|expires)/i.test(t) },
  { id: 'errors', points: 10, message: 'Shows upload error responses.', test: t => /(400|413|415|422|429|error|invalid_file|too large|unsupported)/i.test(t) && /```json/i.test(t) },
  { id: 'examples', points: 9, message: 'Includes concrete curl examples.', test: t => /(curl|```bash|POST\s+\/|PUT\s+\/)/i.test(t) && /(-F|--form|@|multipart|file=)/i.test(t) },
  { id: 'response-contract', points: 6, message: 'Documents response shape.', test: t => /(file_id|id|url|download_url|status|checksum|sha256|created_at)/i.test(t) && /(response|returns|result)/i.test(t) },
  { id: 'retention-access', points: 4, message: 'Covers retention/access control.', test: t => /(retention|delete|expire|permission|authorization|private|public|access control)/i.test(t) },
  { id: 'rate-limits', points: 2, message: 'Mentions rate limits.', test: t => /(rate limit|quota|429|throttle|Retry-After)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditFileUploadContractDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}

function buildWarnings(text) {
  const warnings = [];
  if (/(upload|file)/i.test(text) && !/(size limit|max file|MB|GB|413)/i.test(text)) warnings.push('Upload docs should state file size and payload limits.');
  if (/(MIME|content type|extension)/i.test(text) && !/(allowlist|magic bytes|sniff|validate|unsupported)/i.test(text)) warnings.push('MIME docs should explain validation, allowlists, and content sniffing/magic bytes.');
  if (/(virus|malware|scan)/i.test(text) && !/(quarantine|pending|failed|status|webhook)/i.test(text)) warnings.push('Security scanning docs should explain quarantine/status/failure behavior.');
  if (/(signed URL|presigned|direct upload)/i.test(text) && !/(expires|PUT|Content-Type|complete|callback)/i.test(text)) warnings.push('Signed upload docs should include expiration, PUT requirements, and completion flow.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'upload-endpoints': 'Document upload endpoint paths, methods, authentication, and whether uploads are direct or proxied.',
    multipart: 'Explain multipart/form-data, boundary handling, form field names, file field, and metadata fields.',
    'size-limits': 'State max file size, total payload size, item count, and 413 Payload Too Large behavior.',
    'mime-types': 'Document allowed MIME types, file extensions, content sniffing, magic-byte validation, and unsupported media behavior.',
    'security-scanning': 'Explain virus/malware scanning, quarantine, sanitization, dangerous content handling, and scan failures.',
    metadata: 'List metadata fields such as filename, description, tags, alt text, and custom form fields.',
    'async-processing': 'Document pending/processing/processed/failed statuses, polling, jobs, and webhooks for post-upload processing.',
    'signed-url': 'Explain signed/presigned/direct upload URLs, expiration, required headers, PUT flow, and completion callback.',
    errors: 'Show JSON errors for invalid file, too large, unsupported MIME, scan failed, quota, and validation failures.',
    examples: 'Add curl examples for multipart uploads and direct signed URL uploads.',
    'response-contract': 'Document response shape with file_id, URL/download_url, status, checksum, sha256, and timestamps.',
    'retention-access': 'Explain retention, deletion, expiration, public/private access, authorization, and permissions.',
    'rate-limits': 'Mention upload rate limits, quotas, throttling, 429, and Retry-After.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-file-upload-contract-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
