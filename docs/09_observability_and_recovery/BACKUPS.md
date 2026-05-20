# Backups — Database Backup & Restore Procedures

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `backups`, `database`, `pg_dump`, `restore`, `automation`
- **Related Links:** [FAILOVER_AND_RECOVERY.md](FAILOVER_AND_RECOVERY.md), [COMPLIANCE.md](../07_business_and_operations/COMPLIANCE.md)
- **Last Updated:** 2026-05-20

---

## 1. Backup Strategy

| Type | Frequency | Retention | Method |
|---|---|---|---|
| **Full backup** | Daily at 02:00 UTC | 30 days | `pg_dump` compressed |
| **Incremental** | Every 6 hours | 7 days | WAL archiving |
| **Pre-migration** | Before each Alembic migration | 90 days | `pg_dump` named snapshot |
| **On-demand** | Manual trigger by admin | Until deleted | `pg_dump` named snapshot |

---

## 2. Automated Full Backup Script

```bash
#!/bin/bash
# backup_database.sh — run via cron at 02:00 UTC daily

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
DB_NAME="cypher_db"

# Create compressed backup
pg_dump -Fc -Z9 -f "${BACKUP_DIR}/cypher_${TIMESTAMP}.dump" "${DB_NAME}"

# Remove backups older than 30 days
find "${BACKUP_DIR}" -name "cypher_*.dump" -mtime +30 -delete

echo "[$(date)] Backup completed: cypher_${TIMESTAMP}.dump"
```

### Cron Schedule
```cron
0 2 * * * /scripts/backup_database.sh >> /var/log/backup.log 2>&1
```

---

## 3. Restore Procedures

### Full Restore
```bash
# Stop all services
npm run stop

# Restore from backup
pg_restore -c -d cypher_db /backups/postgres/cypher_20260520_020000.dump

# Run any pending migrations
cd cypher-backend && alembic upgrade head

# Restart services
npm run dev
```

### Point-in-Time Recovery (PITR)
```bash
# Restore base backup
pg_restore -c -d cypher_db /backups/postgres/base_backup.dump

# Replay WAL to specific time
recovery_target_time = '2026-05-20 15:00:00 UTC'
```

---

## 4. Backup Verification

| Check | Frequency | Method |
|---|---|---|
| Backup file exists | Daily (automated) | Script checks file creation |
| Backup file size | Daily (automated) | Alert if < 50% of previous size |
| Restore test | Weekly | Restore to test database and verify |
| Data integrity | Monthly | Row count comparison with production |

---

## 5. What's Backed Up

| Data | Included | Notes |
|---|---|---|
| All database tables | ✅ | Full schema + data |
| Uploaded files | ❌ | Separate file backup process |
| Redis data | ❌ | Ephemeral — reconstructed on restart |
| Environment files | ❌ | Managed separately (secrets manager) |
| ML model files | ❌ | Re-downloadable from HuggingFace |

### File Backup (Separate Process)
```bash
# Backup uploaded files
rsync -avz /app/uploads/ /backups/uploads/

# Run daily after database backup
```
