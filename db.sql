-- 1. Inventory Table
CREATE TABLE inventory (
    item_id VARCHAR(50) PRIMARY KEY,
    stock_count INT NOT NULL CHECK (stock_count >= 0) -- Stock kabhi negative nahi jayega
);

-- Initial Dummy Data Insert
INSERT INTO inventory (item_id, stock_count) VALUES ('item-123', 10);

-- 2. Idempotency Keys Table
CREATE TABLE idempotency_keys (
    idempotency_key VARCHAR(255) PRIMARY KEY,
    response_status INT NOT NULL,
    response_body JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);