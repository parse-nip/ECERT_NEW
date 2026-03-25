# ECERT_NEW

Two parts:

| Folder | What to read |
|--------|----------------|
| **`ecerts/`** | Issue certificates from a CSV (batch script). **Start here:** [`ecerts/README.md`](ecerts/README.md) |
| **`certificate-generator/`** | The website that shows your certificate when someone verifies it. **Start here:** [`certificate-generator/README.md`](certificate-generator/README.md) |

**Order:** Deploy `certificate-generator` → put its URL in `ecerts/.env` as `RENDERER_URL` → run the batch in `ecerts`.
