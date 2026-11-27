-- Immutability enforcement trigger for permit_audit_log
-- Guarantees at database level that safety audit records can never be altered or deleted.

CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'permit_audit_log is immutable: UPDATE and DELETE operations are prohibited for safety compliance';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_permit_audit_log ON permit_audit_log;

CREATE TRIGGER trg_immutable_permit_audit_log
BEFORE UPDATE OR DELETE ON permit_audit_log
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_modification();
