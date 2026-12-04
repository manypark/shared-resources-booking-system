# ADR-002: Soft delete de recursos y snapshot de reserva

- Status: Accepted
- Date: 2026-12-03
- Related issues: #8, #49

## Context

Users must retain readable reservation history after a resource is removed from the catalog. Admins must see ACTIVE and INACTIVE resources, but not DELETED resources. Physical deletion with foreign-key nulling and manual cleanup would add unnecessary complexity to the MVP.

## Decision

Use logical deletion (soft delete) for resources.

Resource lifecycle:
- ACTIVE: visible in the user catalog and bookable.
- INACTIVE: visible to admins but not bookable.
- DELETED: hidden from user catalog and admin active/inactive list; not bookable.

The delete action updates the resource's status to DELETED and sets the deleted timestamp. It does not physically delete the row.

Database model:
- Resource status is constrained to ACTIVE, INACTIVE or DELETED.
- Resource deleted_at is nullable and set when status becomes DELETED.
- Reservation resource_id remains NOT NULL and has a foreign key with ON DELETE RESTRICT, preventing accidental physical deletion.
- Reservation resource_snapshot is immutable JSONB captured at booking time, containing resource name, category identity/label, SVG key and room location when applicable.
- Reservation history reads display data from the snapshot, not the mutable current resource record.

The API endpoint DELETE /admin/resources/:id performs the logical status update. A future physical purge, if required for retention/legal reasons, must be a separate maintenance procedure outside the MVP.

## Alternatives considered

### Physical delete + ON DELETE SET NULL
Keeps reservation rows, but requires nullable resource references and snapshots, and physical deletion can still create more complex history semantics.

### Cascade delete
Rejected because deleting a resource could delete reservations and destroy user history.

### Hide through a boolean flag only
Rejected in favor of an explicit lifecycle status because ACTIVE, INACTIVE and DELETED are distinct business states.

## Consequences

- Deleting a resource is a single state update and does not require altering reservation rows.
- The admin list can filter status IN (ACTIVE, INACTIVE).
- Historical records remain referentially valid.
- The snapshot preserves what the user actually reserved even if resource details are edited later.
- Database storage grows because deleted rows are retained; acceptable for this small MVP.

## Revisit when

Revisit only if a data-retention requirement mandates physical erasure. Such a purge must explicitly preserve or anonymize reservation snapshots according to the retention policy.
