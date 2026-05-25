import re

with open("backend_summary.md", "r") as f:
    backend_summary = f.read()

# Parse routes from backend_summary.md
routes = []
for line in backend_summary.split("\n"):
    if line.startswith("- **"):
        # Example: - **GET** `/static/{path}` ()
        match = re.match(r'- \*\*([A-Z]+)\*\* `([^`]+)` \(([^)]*)\)', line)
        if match:
            method, path, tags = match.groups()
            routes.append((method, path, tags))

# Group routes by base path
groups = {}
for method, path, tags in routes:
    base = path.split('/')[1] if len(path.split('/')) > 1 else '/'
    if base not in groups:
        groups[base] = []
    groups[base].append((method, path, tags))

with open("../docs/01_core_system/API.md", "w") as f:
    f.write("# API.md — Cypher Bug Bounty Platform\n\n")
    f.write("## Document Metadata\n")
    f.write("- **Type:** API Reference\n")
    f.write("- **Tags:** `documentation`, `api`, `backend`\n")
    f.write("- **Relationships:** Depends on platform context and complements implementation references.\n")
    f.write("- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)\n")
    f.write("- **Last Updated:** 2026-05-23\n\n")
    f.write("> Human-readable API reference auto-generated from codebase.\n\n")

    for base, group_routes in groups.items():
        f.write(f"## {base.capitalize()} — `/{base}`\n\n")
        f.write("| Method | Path | Tags |\n")
        f.write("|--------|------|------|\n")
        for method, path, tags in group_routes:
            f.write(f"| `{method}` | `{path}` | {tags} |\n")
        f.write("\n---\n\n")

print("API.md updated successfully")
